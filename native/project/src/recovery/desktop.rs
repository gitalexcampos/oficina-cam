//! Isolated native storage. Same per-key commit order and JSON names as
//! src/desktop/desktop.js and src-tauri/src/storage.rs. No file grants.
use super::{slot_id, Error, Index, Metadata, Snapshot};
use serde_json::Value;
use std::{
    fs::{self, File, OpenOptions},
    io::{self, Read, Write},
    path::{Path, PathBuf},
    sync::atomic::{AtomicU64, Ordering},
    time::{SystemTime, UNIX_EPOCH},
};

const MAX_STATE: u64 = 128 * 1024 * 1024;
const INDEX: &str = "recovery-index.json";

/// Local profile data only. These are opaque locators for the existing native
/// permission service. Store never opens the described files or issues grants.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Locator {
    pub path: String,
    pub name: String,
}

impl Locator {
    fn parse(value: &Value) -> Option<Self> {
        let path = value["path"].as_str().filter(|path| !path.is_empty())?;
        let leaf = path.rsplit(['/', '\\']).next().unwrap_or("");
        Some(Self {
            path: path.to_owned(),
            name: value["name"].as_str().unwrap_or(leaf).to_owned(),
        })
    }

    fn value(&self) -> Value {
        serde_json::json!({"path": self.path, "name": self.name})
    }
}

#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Links {
    pub project: Option<Locator>,
    pub source: Option<Locator>,
}

pub struct Store {
    root: PathBuf,
    #[cfg(windows)]
    _dir: File,
}

fn check(meta: &fs::Metadata, directory: bool) -> Result<(), Error> {
    #[cfg(windows)]
    {
        use std::os::windows::fs::MetadataExt;
        if meta.file_attributes() & 0x400 != 0 {
            return Err(Error::NotAllowed);
        }
    }
    if (directory && !meta.is_dir()) || (!directory && !meta.is_file()) {
        return Err(Error::NotAllowed);
    }
    Ok(())
}

fn key(slot: &str) -> Result<String, Error> {
    if slot == "legacy" {
        Ok("recovery.json".to_owned())
    } else {
        Ok(format!("recovery-tab-{}.json", slot_id(slot)?))
    }
}

fn io_error(error: io::Error) -> Error {
    match error.kind() {
        io::ErrorKind::PermissionDenied => Error::NotAllowed,
        _ => Error::Operation,
    }
}

impl Store {
    /// The caller supplies a private profile under an already trusted parent directory.
    pub fn open(root: &Path) -> Result<Self, Error> {
        match fs::create_dir(root) {
            Err(e) if e.kind() != io::ErrorKind::AlreadyExists => return Err(io_error(e)),
            _ => {}
        }
        check(&root.symlink_metadata().map_err(io_error)?, true)?;
        #[cfg(windows)]
        let dir = {
            use std::os::windows::fs::OpenOptionsExt;
            let dir = OpenOptions::new()
                .read(true)
                .share_mode(3)
                .custom_flags(0x0220_0000)
                .open(root)
                .map_err(io_error)?;
            check(&dir.metadata().map_err(io_error)?, true)?;
            dir
        };
        Ok(Self {
            root: root.canonicalize().map_err(io_error)?,
            #[cfg(windows)]
            _dir: dir,
        })
    }

    fn open_file(&self, file: &str, lock: bool) -> Result<File, io::Error> {
        let path = self.root.join(file);
        if let Ok(meta) = path.symlink_metadata() {
            check(&meta, false).map_err(|_| io::ErrorKind::PermissionDenied)?;
        }
        let mut builder = OpenOptions::new();
        builder.read(true).write(lock).create(lock);
        #[cfg(windows)]
        {
            use std::os::windows::fs::OpenOptionsExt;
            builder.share_mode(3).custom_flags(0x0020_0000);
        }
        let f = builder.open(path)?;
        check(&f.metadata()?, false).map_err(|_| io::ErrorKind::PermissionDenied)?;
        Ok(f)
    }

    fn lock(&self) -> Result<File, Error> {
        let lock = self.open_file("recovery.lock", true).map_err(io_error)?;
        lock.lock().map_err(io_error)?;
        Ok(lock)
    }

    fn read_data(&self, file: &str) -> Result<Value, Error> {
        let input = match self.open_file(file, false) {
            Ok(input) => input,
            Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(Value::Null),
            Err(e) => return Err(io_error(e)),
        };
        if input.metadata().map_err(io_error)?.len() > MAX_STATE {
            return Err(Error::Data);
        }
        let mut bytes = Vec::new();
        input
            .take(MAX_STATE + 1)
            .read_to_end(&mut bytes)
            .map_err(io_error)?;
        if bytes.len() as u64 > MAX_STATE {
            return Err(Error::Data);
        }
        serde_json::from_slice(&bytes).map_err(|_| Error::Data)
    }

    fn write_data(&self, file: &str, value: &Value) -> Result<(), Error> {
        let path = self.root.join(file);
        if let Ok(meta) = path.symlink_metadata() {
            check(&meta, false)?;
        }
        let bytes = serde_json::to_vec(value).map_err(|_| Error::Data)?;
        if bytes.len() as u64 > MAX_STATE {
            return Err(Error::Data);
        }
        static SERIAL: AtomicU64 = AtomicU64::new(0);
        let stage = loop {
            let id = SERIAL.fetch_add(1, Ordering::Relaxed);
            let pending = self
                .root
                .join(format!(".recovery-{}-{id}.tmp", std::process::id()));
            match File::create_new(&pending) {
                Err(e) if e.kind() == io::ErrorKind::AlreadyExists => continue,
                Err(e) => return Err(io_error(e)),
                Ok(out) => break (pending, out),
            }
        };
        let (pending, mut out) = stage;
        let result = out.write_all(&bytes).and_then(|_| out.sync_all());
        drop(out);
        let committed = result.and_then(|_| fs::rename(&pending, &path));
        if committed.is_err() {
            let _ = fs::remove_file(pending);
        }
        committed.map_err(io_error)
    }

    // IndexedDB keys and application slot IDs are case-sensitive. Do not let
    // Windows overwrite a different slot merely because it resolves to this path.
    fn check_identity(&self, file: &str) -> Result<(), Error> {
        let path = self.root.join(file);
        if let Ok(meta) = path.symlink_metadata() {
            check(&meta, false)?;
            #[cfg(windows)]
            {
                for row in fs::read_dir(&self.root).map_err(io_error)? {
                    if row.map_err(io_error)?.file_name() == file {
                        return Ok(());
                    }
                }
                return Err(Error::Data);
            }
        }
        Ok(())
    }

    fn snapshot(&self, slot: &str) -> Result<Option<(Snapshot, Links)>, Error> {
        let value = self.read_data(&key(slot)?)?;
        if value.is_null() {
            return Ok(None);
        }
        let now = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map_err(|_| Error::Operation)?;
        let links = Links {
            project: Locator::parse(&value["projectHandle"]),
            source: Locator::parse(&value["sourceHandle"]),
        };
        let record = Snapshot::parse(value, now.as_millis() as u64)?;
        if record.slot() != slot {
            return Err(Error::Data);
        }
        Ok(Some((record, links)))
    }

    fn index(&self) -> Result<Index, Error> {
        let index = self.read_data(INDEX)?;
        if index.is_null() {
            let legacy = self.snapshot("legacy")?;
            return Ok(Index::legacy(legacy.as_ref().map(|(record, _)| record)));
        }
        Index::parse(&index, false)
    }

    pub fn list(&self) -> Result<Vec<Metadata>, Error> {
        let _lock = self.lock()?;
        Ok(self.index()?.list())
    }

    pub fn read(&self, requested: Option<&str>) -> Result<Option<Snapshot>, Error> {
        Ok(self.read_with_links(requested)?.map(|(record, _)| record))
    }

    pub fn read_with_links(
        &self,
        requested: Option<&str>,
    ) -> Result<Option<(Snapshot, Links)>, Error> {
        let _lock = self.lock()?;
        if let Some(slot) = requested {
            return self.snapshot(slot);
        }
        self.index()?
            .select(None)?
            .map(|slot| self.snapshot(slot))
            .transpose()
            .map(Option::flatten)
    }

    pub fn save(&self, record: &Snapshot) -> Result<(), Error> {
        self.save_with_links(record, &Links::default())
    }

    pub fn save_with_links(&self, record: &Snapshot, links: &Links) -> Result<(), Error> {
        let _lock = self.lock()?;
        let next = self.index()?.replace(record)?;
        let file = key(record.slot())?;
        self.check_identity(&file)?;
        let mut local = record.value();
        if let Some(project) = &links.project {
            local["projectHandle"] = project.value();
        }
        if let Some(source) = &links.source {
            local["sourceHandle"] = source.value();
        }
        self.write_data(&file, &local)?;
        self.write_data(INDEX, &next.value())
    }

    pub fn remove(&self, requested: Option<&str>) -> Result<(), Error> {
        let _lock = self.lock()?;
        let index = self.index()?;
        let file = index.select(requested)?.map(key).transpose()?;
        let next = index.remove(requested)?;
        if let Some(file) = file {
            self.check_identity(&file)?;
            self.write_data(INDEX, &next.value())?;
            self.write_data(&file, &Value::Null)?;
        }
        Ok(())
    }
}
