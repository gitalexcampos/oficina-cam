// The webview receives only a short-lived ticket. Selecting a folder never
// grants general file access or stores the selected path in project settings.
use super::{dialog_text, storage::{error, io_error, MAX_FILE_BYTES}};
use base64::{engine::general_purpose::STANDARD, Engine};
use serde::Deserialize;
use std::{collections::HashSet, fs::{self, File}, io::{ErrorKind, Write}, path::Path, sync::Mutex};
use tempfile::TempDir;

const CHUNK: usize = 768 * 1024;

#[derive(Deserialize)]
pub struct ProgramFile {
    name: String,
    size: usize,
}

fn invalid() -> String { error("DataError", "batchInvalid") }

fn validate(files: &[ProgramFile]) -> Result<(), String> {
    if !(2..=1000).contains(&files.len()) { return Err(invalid()); }
    let mut names = HashSet::new();
    for file in files {
        if file.size > MAX_FILE_BYTES { return Err(error("DataError", "batchTooLarge")); }
        let (stem, ext) = file.name.rsplit_once('.').ok_or_else(invalid)?;
        // Numbered, flat CAM filenames only. Keep custom dialect extensions
        // consistent with the validation in custom-profiles.js.
        if file.size == 0 || file.name.len() > 230 || !stem.starts_with(|c: char| c.is_ascii_digit())
            || !stem.bytes().all(|c| c.is_ascii_alphanumeric() || matches!(c, b'-' | b'_'))
            || !(1..=8).contains(&ext.len()) || !ext.bytes().all(|c| c.is_ascii_alphanumeric())
            || matches!(ext.to_ascii_lowercase().as_str(),
                "exe"|"cmd"|"bat"|"ps1"|"com"|"sh"|"js"|"vbs"|"hta"|"htm"|"html"|"app"|"msi"|"scr"|"lnk"|
                "url"|"svg"|"reg"|"dll"|"jar"|"py"|"php"|"cpl"|"wsf"|"jse"|"vbe"|"scf"|"pif"|"desktop"|
                "zip"|"chm"|"mjs"|"iso"|"xml")
            || !names.insert(file.name.to_ascii_lowercase()) {
            return Err(invalid());
        }
    }
    Ok(())
}

struct Batch {
    // Close the active file before TempDir cleanup on Windows.
    current: Option<File>,
    stage: TempDir,
    files: Vec<ProgramFile>,
    index: usize,
    written: usize,
}

impl Batch {
    fn new(parent: &Path, files: Vec<ProgramFile>) -> Result<Self, String> {
        let directory = fs::canonicalize(parent).map_err(io_error)?;
        let stage = tempfile::Builder::new().prefix(".oficina-pending-").rand_bytes(16)
            .tempdir_in(directory).map_err(io_error)?;
        Ok(Self { current: None, stage, files, index: 0, written: 0 })
    }

    fn ticket(&self) -> &str {
        self.stage.path().file_name().unwrap().to_str().unwrap()
    }

    fn write(&mut self, index: usize, offset: usize, data: &str) -> Result<(), String> {
        let meta = self.files.get(self.index).ok_or_else(invalid)?;
        if index != self.index || offset != self.written || data.len() > CHUNK / 3 * 4 { return Err(invalid()); }
        let bytes = STANDARD.decode(data).map_err(|_| invalid())?;
        if bytes.is_empty() || bytes.len() > meta.size - self.written { return Err(invalid()); }
        if self.current.is_none() {
            let path = self.stage.path().join(format!(".{index}.part"));
            self.current = Some(File::create_new(path).map_err(io_error)?);
        }
        let file = self.current.as_mut().ok_or_else(invalid)?;
        file.write_all(&bytes).map_err(io_error)?;
        self.written += bytes.len();
        if self.written == meta.size {
            file.sync_all().map_err(io_error)?;
            self.current = None;
            self.index += 1;
            self.written = 0;
        }
        Ok(())
    }

    fn publish(self) -> Result<String, String> {
        if self.index != self.files.len() { return Err(invalid()); }
        let stage = self.stage.path();
        for (index, file) in self.files.iter().enumerate() {
            fs::rename(stage.join(format!(".{index}.part")), stage.join(&file.name)).map_err(io_error)?;
        }
        // Entirely on the chosen filesystem. Files stay in a private staging
        // directory until every NC program has been written and synced.
        let parent = stage.parent().ok_or_else(invalid)?;
        for n in 1..=10000 {
            let name = if n == 1 { "Oficina-CAM".into() } else { format!("Oficina-CAM-{n}") };
            let target = parent.join(&name);
            match fs::symlink_metadata(&target) {
                Ok(_) => continue,
                Err(e) if e.kind() == ErrorKind::NotFound => (),
                Err(e) => return Err(io_error(e)),
            }
            match fs::rename(stage, target) {
                Ok(()) => { let _ = self.stage.keep(); return Ok(name); }
                Err(e) if matches!(e.kind(), ErrorKind::AlreadyExists | ErrorKind::DirectoryNotEmpty) => continue,
                Err(e) => return Err(io_error(e)),
            }
        }
        Err(error("OperationError", "batchWriteFailed"))
    }
}

#[derive(Default)]
pub struct GcodeBatches(Mutex<Option<Batch>>);

#[tauri::command]
pub async fn begin_gcode_batch(files: Vec<ProgramFile>, language: Option<String>,
                               batches: tauri::State<'_, GcodeBatches>) -> Result<Option<String>, String> {
    validate(&files)?;
    let title = dialog_text(language.as_deref(), [
        "Choose a folder for the CNC programs", "Escolha uma pasta para os programas CNC",
        "Elija una carpeta para los programas CNC", "Ordner für die CNC-Programme auswählen",
        "Scegli una cartella per i programmi CNC", "Choisir un dossier pour les programmes CNC",
        "Выберите папку для программ ЧПУ",
        "CNC programları için bir klasör seçin",
        "Wybierz folder na programy CNC",
    ]);
    let Some(folder) = rfd::AsyncFileDialog::new().set_title(title).pick_folder().await else { return Ok(None) };
    let batch = Batch::new(folder.path(), files)?;
    let ticket = batch.ticket().to_owned();
    // A new explicit folder selection also clears an abandoned webview session.
    *batches.0.lock().map_err(|_| invalid())? = Some(batch);
    Ok(Some(ticket))
}

#[tauri::command]
pub async fn write_gcode_chunk(ticket: String, index: usize, offset: usize, bytes_base64: String,
                               batches: tauri::State<'_, GcodeBatches>) -> Result<(), String> {
    let mut pending = batches.0.lock().map_err(|_| invalid())?;
    let batch = pending.as_mut().filter(|b| b.ticket() == ticket).ok_or_else(invalid)?;
    let result = batch.write(index, offset, &bytes_base64);
    if result.is_err() { *pending = None; }
    result
}

#[tauri::command]
pub async fn end_gcode_batch(ticket: String, commit: bool,
                             batches: tauri::State<'_, GcodeBatches>) -> Result<Option<String>, String> {
    let mut pending = batches.0.lock().map_err(|_| invalid())?;
    if !pending.as_ref().is_some_and(|b| b.ticket() == ticket) { return Err(invalid()); }
    let batch = pending.take().ok_or_else(invalid)?;
    if commit { batch.publish().map(Some) } else { Ok(None) }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn programs() -> Vec<ProgramFile> {
        ["01-T1-rough.nc", "02-T2-parallel.nc", "03-T1-contour.nc"].into_iter()
            .map(|name| ProgramFile { name: name.into(), size: 6 }).collect()
    }

    #[test]
    fn filenames_and_metadata_are_rejected_before_picking() {
        validate(&programs()).unwrap();
        for name in ["..\\x.nc", "1/../x.nc", "C:\\1.nc", "1.nc:stream", "1.nc ", "01-T1.ExE",
                     "01-T1.ps1", "01-T1.cmd", "01-T1.hta", "02-t2-PARALLEL.NC", "1.a/b", "1.nc.nc", "1."] {
            let mut files = programs();
            files[0].name = name.into();
            assert_eq!(validate(&files), Err(invalid()), "{name}");
        }
        let mut files = programs();
        files[0].name = "01-T1-XYZ.mpf".into();
        validate(&files).unwrap();
        files[0].size = 0;
        assert_eq!(validate(&files), Err(invalid()));
        files[0].size = MAX_FILE_BYTES + 1;
        assert!(validate(&files).unwrap_err().contains("batchTooLarge"));
        assert_eq!(validate(&files[1..2]), Err(invalid()));
    }

    #[test]
    fn batches_publish_once_and_preserve_existing_files_and_nc_bytes() {
        let root = tempfile::tempdir().unwrap();
        let parent = root.path();
        fs::create_dir(parent.join("Oficina-CAM")).unwrap();
        let existing = parent.join("Oficina-CAM/01-T1-rough.nc");
        fs::write(&existing, b"old").unwrap();
        fs::write(parent.join("Oficina-CAM-2"), b"file").unwrap();
        for n in [3, 4] {
            let mut batch = Batch::new(parent, programs()).unwrap();
            let target = parent.join(format!("Oficina-CAM-{n}"));
            for index in 0..3 {
                batch.write(index, 0, &STANDARD.encode(b"G0")).unwrap();
                batch.write(index, 2, &STANDARD.encode(format!("X{index}\r\n"))).unwrap();
                assert!(!target.exists());
            }
            assert_eq!(batch.publish().unwrap(), format!("Oficina-CAM-{n}"));
            for (i, file) in programs().iter().enumerate() {
                assert_eq!(fs::read(target.join(&file.name)).unwrap(), format!("G0X{i}\r\n").as_bytes());
            }
            assert_eq!(fs::read_dir(target).unwrap().count(), 3);
        }
        assert_eq!(fs::read(existing).unwrap(), b"old");
        assert_eq!(fs::read(parent.join("Oficina-CAM-2")).unwrap(), b"file");
        assert_eq!(fs::read_dir(parent).unwrap().count(), 4);
    }

    #[test]
    fn wrong_offsets_and_interrupted_batches_never_publish() {
        let root = tempfile::tempdir().unwrap();
        let mut batch = Batch::new(root.path(), programs()).unwrap();
        assert!(batch.write(1, 0, "RzA=").is_err());
        assert!(batch.write(0, 0, "").is_err());
        assert!(batch.write(0, 0, "!!").is_err());
        assert!(batch.write(0, 0, &STANDARD.encode(b"1234567")).is_err());
        batch.write(0, 0, "RzA=").unwrap();
        assert!(batch.write(0, 0, "RzA=").is_err());
        assert!(batch.publish().is_err());
        assert_eq!(fs::read_dir(root.path()).unwrap().count(), 0);
        let mut batch = Batch::new(root.path(), programs()).unwrap();
        batch.write(0, 0, &STANDARD.encode(b"G0X0\r\n")).unwrap();
        batch.write(1, 0, "RzA=").unwrap();
        drop(batch);
        assert_eq!(fs::read_dir(root.path()).unwrap().count(), 0);
    }
}
