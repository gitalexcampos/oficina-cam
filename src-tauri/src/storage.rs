use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{collections::BTreeMap, fs, io::Write, path::{Path, PathBuf}, sync::Mutex};

pub const MAX_FILE_BYTES: usize = 256 * 1024 * 1024;
const MAX_STATE_BYTES: usize = 128 * 1024 * 1024;

pub fn error(name: &str, message: impl std::fmt::Display) -> String {
    format!("{name}: {message}")
}

pub fn io_error(err: std::io::Error) -> String {
    let name = match err.kind() {
        std::io::ErrorKind::NotFound => "NotFoundError",
        std::io::ErrorKind::PermissionDenied => "NotAllowedError",
        _ => "OperationError",
    };
    error(name, err)
}

// Resolve the selected identity, not a lexical path prefix. A later symlink
// replacement must not grant access to a different file on the computer.
pub fn canonical_file(path: &Path) -> Result<PathBuf, String> {
    if !path.is_absolute() {
        return Err(error("NotAllowedError", "O caminho do arquivo deve ser absoluto."));
    }
    match fs::metadata(path) {
        Ok(metadata) => {
            if !metadata.is_file() {
                return Err(error("NotAllowedError", "Selecione um arquivo, não uma pasta ou dispositivo."));
            }
            fs::canonicalize(path).map_err(io_error)
        }
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
            let parent = path.parent().ok_or_else(|| error("NotFoundError", "Pasta não encontrada."))?;
            let name = path.file_name().ok_or_else(|| error("DataError", "Nome de arquivo inválido."))?;
            Ok(fs::canonicalize(parent).map_err(io_error)?.join(name))
        }
        Err(e) => Err(io_error(e)),
    }
}

pub fn path_string(path: &Path) -> Result<String, String> {
    path.to_str().map(str::to_owned).ok_or_else(|| error("DataError", "O nome do arquivo não pode ser representado em Unicode."))
}

pub fn atomic_write(path: &Path, bytes: &[u8]) -> Result<(), String> {
    let parent = path.parent().ok_or_else(|| error("NotFoundError", "Pasta de destino não encontrada."))?;
    let mut pending = tempfile::NamedTempFile::new_in(parent).map_err(io_error)?;
    if let Ok(old) = fs::metadata(path) {
        if !old.is_file() { return Err(error("NotAllowedError", "O destino não é um arquivo.")); }
        pending.as_file().set_permissions(old.permissions()).map_err(io_error)?;
    }
    pending.write_all(bytes).map_err(io_error)?;
    pending.as_file().sync_all().map_err(io_error)?;
    pending.persist(path).map_err(|e| io_error(e.error))?;
    Ok(())
}

#[derive(Clone, Default, Deserialize, Serialize)]
struct Access {
    read: bool,
    write: bool,
}

const RECOVERY_CHUNK: usize = 512 * 1024;
const RECOVERY_MAX: usize = 64 * 1024 * 1024;
const RECOVERY_HEADER: usize = 4096;

#[derive(Default)]
struct RecoveryTransfer {
    id: u32,
    total: usize,
    bytes: Vec<u8>,
}

pub struct DesktopStorage {
    root: PathBuf,
    grants: Mutex<BTreeMap<String, Access>>,
    io: Mutex<()>,
    recovery: Mutex<RecoveryTransfer>,
}

impl DesktopStorage {
    pub fn new(root: PathBuf) -> Result<Self, String> {
        fs::create_dir_all(&root).map_err(io_error)?;
        let path = root.join("file-access.json");
        let grants = match fs::read(&path) {
            Ok(bytes) => serde_json::from_slice(&bytes).map_err(|e| error("DataError", format!("Não foi possível ler os vínculos de arquivos: {e}")))?,
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => BTreeMap::new(),
            Err(e) => return Err(io_error(e)),
        };
        Ok(Self { root, grants: Mutex::new(grants), io: Mutex::new(()), recovery: Mutex::default() })
    }

    // Only native file dialogs call this. A path loaded from a .ofcam, settings,
    // recovery record, or arbitrary frontend command never creates a grant.
    pub fn grant_selected(&self, path: &Path, writable: bool) -> Result<PathBuf, String> {
        let canonical = canonical_file(path)?;
        let key = path_string(&canonical)?;
        let _io = self.io.lock().map_err(|_| error("OperationError", "Armazenamento ocupado."))?;
        let mut grants = self.grants.lock().map_err(|_| error("OperationError", "Vínculos ocupados."))?;
        let mut next = grants.clone();
        let access = next.entry(key).or_default();
        access.read = true;
        access.write |= writable;
        let bytes = serde_json::to_vec(&next).map_err(|e| error("DataError", e))?;
        atomic_write(&self.root.join("file-access.json"), &bytes)?;
        *grants = next;
        Ok(canonical)
    }

    pub fn allowed_file(&self, path: &Path, writable: bool) -> Result<PathBuf, String> {
        let canonical = canonical_file(path)?;
        let key = path_string(&canonical)?;
        let grants = self.grants.lock().map_err(|_| error("OperationError", "Vínculos ocupados."))?;
        let allowed = grants.get(&key).map(|a| if writable { a.write } else { a.read }).unwrap_or(false);
        if !allowed {
            return Err(error("NotAllowedError", "Selecione este arquivo na janela de abrir ou salvar do Oficina CAM."));
        }
        Ok(canonical)
    }

    pub fn read_file(&self, path: &Path) -> Result<(Vec<u8>, fs::Metadata), String> {
        let path = self.allowed_file(path, false)?;
        let metadata = fs::metadata(&path).map_err(io_error)?;
        if metadata.len() > MAX_FILE_BYTES as u64 { return Err(error("DataError", "O arquivo excede 256 MB.")); }
        let bytes = fs::read(path).map_err(io_error)?;
        if bytes.len() > MAX_FILE_BYTES { return Err(error("DataError", "O arquivo excede 256 MB.")); }
        Ok((bytes, metadata))
    }

    pub fn write_file(&self, path: &Path, bytes: &[u8]) -> Result<(), String> {
        if bytes.len() > MAX_FILE_BYTES { return Err(error("DataError", "O arquivo excede 256 MB.")); }
        let path = self.allowed_file(path, true)?;
        let _io = self.io.lock().map_err(|_| error("OperationError", "Armazenamento ocupado."))?;
        atomic_write(&path, bytes)
    }

    fn state_path(&self, key: &str) -> Result<PathBuf, String> {
        let recovery_slot = key.strip_prefix("recovery-tab-").is_some_and(|slot| {
            !slot.is_empty() && slot.len() <= 80 && slot.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
        });
        if !matches!(key, "settings" | "recovery" | "recovery-index" | "links") && !recovery_slot {
            return Err(error("NotAllowedError", "Área de armazenamento inválida."));
        }
        Ok(self.root.join(format!("{key}.json")))
    }

    pub fn read_data(&self, key: &str) -> Result<Value, String> {
        let path = self.state_path(key)?;
        let _io = self.io.lock().map_err(|_| error("OperationError", "Armazenamento ocupado."))?;
        match fs::read(&path) {
            Ok(bytes) => serde_json::from_slice(&bytes).map_err(|e| error("DataError", format!("Dados locais inválidos ({key}): {e}"))),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(Value::Null),
            Err(e) => Err(io_error(e)),
        }
    }

    // Keep at most one incomplete packet. A fresh start supersedes an
    // interrupted transfer, and stale continuations cannot affect its successor.
    pub fn write_recovery_chunk(&self, packet: &[u8]) -> Result<u32, String> {
        let invalid = || error("DataError", "Cópia de recuperação inválida.");
        if packet.len() < 12 { return Err(invalid()); }
        let read = |i: usize| u32::from_le_bytes(packet[i..i + 4].try_into().unwrap());
        let (id, offset, total) = (read(0), read(4) as usize, read(8) as usize);
        let chunk = &packet[12..];
        let mut pending = self.recovery.lock().map_err(|_| error("OperationError", "Armazenamento ocupado."))?;
        if id == 0 && offset == 0 && !chunk.is_empty() {
            let id = pending.id.checked_add(1).ok_or_else(invalid)?;
            *pending = RecoveryTransfer { id, total, bytes: Vec::new() };
        } else if id == 0 || id != pending.id || pending.bytes.is_empty() {
            return Err(invalid());
        } else if total == 0 && offset == 0 && chunk.is_empty() {
            pending.bytes = Vec::new();
            return Ok(id);
        }
        if total > RECOVERY_MAX + RECOVERY_HEADER + 1 || total != pending.total ||
            offset != pending.bytes.len() || offset >= total || chunk.len() != RECOVERY_CHUNK.min(total - offset) {
            pending.bytes = Vec::new();
            return Err(invalid());
        }
        // Grow only for bytes actually received, never for a claimed total.
        if offset + chunk.len() == total { pending.bytes.reserve_exact(chunk.len()); }
        pending.bytes.extend_from_slice(chunk);
        if pending.bytes.len() == total {
            self.write_recovery_utf8(&std::mem::take(&mut pending.bytes))?;
        }
        Ok(pending.id)
    }

    // Only unlinked tab snapshots use this transport. No filesystem paths,
    // grants or storage keys can be supplied in the metadata.
    fn write_recovery_utf8(&self, packet: &[u8]) -> Result<(), String> {
        #[derive(Deserialize, Serialize)]
        #[serde(rename_all = "camelCase", deny_unknown_fields)]
        struct Metadata { slot_id: String, name: String, saved_at: u64 }
        #[derive(Serialize)]
        #[serde(rename_all = "camelCase")]
        struct Snapshot<'a> {
            #[serde(flatten)]
            metadata: Metadata,
            raw: &'a str,
            project_handle: (),
            source_handle: (),
        }

        let invalid = || error("DataError", "Cópia de recuperação inválida.");
        let end = packet.iter().take(RECOVERY_HEADER + 1).position(|&b| b == b'\n').ok_or_else(invalid)?;
        if packet.first() != Some(&b'{') { return Err(invalid()); }
        let metadata: Metadata = serde_json::from_slice(&packet[..end]).map_err(|_| invalid())?;
        let bytes = &packet[end + 1..];
        if metadata.slot_id == "legacy" || metadata.name.encode_utf16().count() > 160 ||
            metadata.saved_at > 9_007_199_254_740_991 || bytes.is_empty() || bytes.len() > RECOVERY_MAX {
            return Err(invalid());
        }
        let raw = std::str::from_utf8(bytes).map_err(|_| invalid())?;
        let key = format!("recovery-tab-{}", metadata.slot_id);
        self.write_data(&key, &Snapshot { metadata, raw, project_handle: (), source_handle: () })
    }

    pub fn write_data(&self, key: &str, value: &impl Serialize) -> Result<(), String> {
        let path = self.state_path(key)?;
        let bytes = serde_json::to_vec(value).map_err(|e| error("DataError", e))?;
        if bytes.len() > MAX_STATE_BYTES { return Err(error("DataError", "Os dados locais excedem 128 MB.")); }
        let _io = self.io.lock().map_err(|_| error("OperationError", "Armazenamento ocupado."))?;
        atomic_write(&path, &bytes)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn file_access_requires_native_selection_and_survives_restart() {
        let root = tempfile::tempdir().unwrap();
        let files = tempfile::tempdir().unwrap();
        let chosen = files.path().join("modelo.stl");
        fs::write(&chosen, b"STL").unwrap();
        let store = DesktopStorage::new(root.path().to_owned()).unwrap();
        assert!(store.read_file(&chosen).is_err());
        let selected = store.grant_selected(&chosen, false).unwrap();
        assert_eq!(store.read_file(&selected).unwrap().0, b"STL");
        assert!(store.write_file(&selected, b"changed").is_err());
        let reopened = DesktopStorage::new(root.path().to_owned()).unwrap();
        assert_eq!(reopened.read_file(&selected).unwrap().0, b"STL");
        assert!(reopened.write_file(&selected, b"changed").is_err());
    }

    #[test]
    fn project_save_is_atomic_and_state_cannot_grant_access() {
        let root = tempfile::tempdir().unwrap();
        let files = tempfile::tempdir().unwrap();
        let chosen = files.path().join("projeto.ofcam");
        let store = DesktopStorage::new(root.path().to_owned()).unwrap();
        store.write_data("links", &json!({"injected": {"path": chosen}})).unwrap();
        assert!(store.write_file(&chosen, b"denied").is_err());
        let selected = store.grant_selected(&chosen, true).unwrap();
        store.write_file(&selected, b"first").unwrap();
        store.write_file(&selected, b"second").unwrap();
        assert_eq!(fs::read(&selected).unwrap(), b"second");
        assert_eq!(fs::read_dir(files.path()).unwrap().count(), 1);
    }

    #[test]
    fn state_keys_are_separate_and_cannot_traverse() {
        let root = tempfile::tempdir().unwrap();
        let store = DesktopStorage::new(root.path().to_owned()).unwrap();
        assert_eq!(store.read_data("settings").unwrap(), Value::Null);
        store.write_data("settings", &json!({"fresas": "kept"})).unwrap();
        store.write_data("recovery", &json!({"raw": "project"})).unwrap();
        store.write_data("recovery", &Value::Null).unwrap();
        assert_eq!(store.read_data("settings").unwrap(), json!({"fresas": "kept"}));
        assert_eq!(store.read_data("recovery").unwrap(), Value::Null);
        assert!(store.write_data("../outside", &Value::Null).is_err());
        assert!(store.write_data("file-access", &json!({})).is_err());
    }

    #[test]
    fn recovery_slots_are_independent_and_reject_path_traversal() {
        let root = tempfile::tempdir().unwrap();
        let store = DesktopStorage::new(root.path().to_owned()).unwrap();
        store.write_data("recovery", &json!({"raw":"legacy"})).unwrap();
        store.write_data("recovery-tab-a-1", &json!({"raw":"project A"})).unwrap();
        store.write_data("recovery-tab-b_2", &json!({"raw":"project B"})).unwrap();
        store.write_data("recovery-index", &json!({"latest":"a-1"})).unwrap();
        store.write_data("recovery-tab-a-1", &json!({"raw":"updated A"})).unwrap();
        assert_eq!(store.read_data("recovery-tab-a-1").unwrap(),json!({"raw":"updated A"}));
        assert_eq!(store.read_data("recovery-tab-b_2").unwrap(),json!({"raw":"project B"}));
        assert_eq!(store.read_data("recovery").unwrap(),json!({"raw":"legacy"}));
        for key in ["recovery-tab-", "recovery-tab-../settings", "recovery-tab-a/b", "recovery-tab-a\\b", "recovery-tab-a.json", "recovery-other"] {
            assert!(store.write_data(key,&Value::Null).is_err());
        }
        assert!(store.write_data(&format!("recovery-tab-{}","a".repeat(81)),&Value::Null).is_err());
    }

    #[test]
    fn recovery_chunks_are_ordered_bounded_and_atomic_across_retries() {
        fn frame(id: u32, offset: usize, total: usize, bytes: &[u8]) -> Vec<u8> {
            let mut packet = Vec::new();
            for n in [id, offset as u32, total as u32] { packet.extend_from_slice(&n.to_le_bytes()); }
            packet.extend_from_slice(bytes);
            packet
        }
        let root = tempfile::tempdir().unwrap();
        let store = DesktopStorage::new(root.path().to_owned()).unwrap();
        let header = "{\"slotId\":\"new\",\"name\":\"Peça\",\"savedAt\":1}\n";
        // Split a four-byte code point between requests.
        let raw = format!("\"{}🛠\"", "x".repeat(RECOVERY_CHUNK - header.len() - 2));
        let record = format!("{header}{raw}");
        let total = record.len();
        let (first, last) = record.as_bytes().split_at(RECOVERY_CHUNK);
        let send = |id, offset, total, bytes: &[u8]| store.write_recovery_chunk(&frame(id, offset, total, bytes));
        let start = || send(0, 0, total, first).unwrap();
        let finish = |id| send(id, RECOVERY_CHUNK, total, last);
        assert!(store.write_recovery_chunk(&[0; 11]).is_err());
        assert!(send(0, 0, RECOVERY_MAX + RECOVERY_HEADER + 2, first).is_err());
        assert!(send(0, 0, total, record.as_bytes()).is_err());
        assert!(send(0, 0, total, last).is_err());
        assert!(finish(1).is_err());
        for (offset, size) in [(0, total), (RECOVERY_CHUNK + 1, total), (RECOVERY_CHUNK, total + 1)] {
            let id = start();
            assert!(send(id, offset, size, last).is_err());
            assert!(finish(id).is_err());
        }
        let cancelled = start();
        send(cancelled, 0, 0, &[]).unwrap();
        assert!(finish(cancelled).is_err());
        let stale = start();
        let current = start();
        assert_ne!(stale, current);
        assert!(finish(stale).is_err());
        assert!(send(stale, 0, 0, &[]).is_err());
        assert_eq!(fs::read_dir(root.path()).unwrap().count(), 0);
        assert_eq!(finish(current).unwrap(), current);
        assert!(finish(current).is_err());
        let abandoned = start();
        assert!(send(abandoned, RECOVERY_CHUNK, total, &[]).is_err());
        assert_eq!(store.read_data("recovery-tab-new").unwrap()["raw"], raw);
        assert_eq!(fs::read_dir(root.path()).unwrap().count(), 1);
    }

    #[test]
    fn unlinked_recovery_packets_preserve_the_existing_record_and_reject_bad_input() {
        let root = tempfile::tempdir().unwrap();
        let store = DesktopStorage::new(root.path().to_owned()).unwrap();
        let meta = json!({"slotId":"a_1-2", "name":"Peça 🛠.ofcam", "savedAt":1234});
        let raw = "{\r\n  \"title\": \"Peça 🛠 • 漢字\"\n}\n";
        let packet = format!("{meta}\n{raw}");
        store.write_recovery_utf8(packet.as_bytes()).unwrap();
        let expected = json!({"slotId":"a_1-2", "name":"Peça 🛠.ofcam", "savedAt":1234,
            "raw":raw, "projectHandle":null, "sourceHandle":null});
        let store = DesktopStorage::new(root.path().to_owned()).unwrap();
        assert_eq!(store.read_data("recovery-tab-a_1-2").unwrap(), expected);
        for (field, value) in [
            ("slotId", json!("../settings")), ("slotId", json!("..\\links")),
            ("slotId", json!("")), ("slotId", json!("legacy")), ("slotId", json!("x".repeat(81))),
            ("name", json!("🛠".repeat(81))), ("savedAt", json!(-1)), ("savedAt", json!(1.5)),
            ("savedAt", json!(9_007_199_254_740_992u64)), ("key", json!("file-access")),
            ("sourceHandle", json!({"path":"file"})), ("projectHandle", json!({"path":"file"})),
        ] {
            let mut bad = meta.clone();
            bad[field] = value;
            assert!(store.write_recovery_utf8(format!("{bad}\ninvalid").as_bytes()).is_err());
        }
        for packet in [format!("{meta}"), format!("{meta}\n"), format!("{meta}{}\nx", " ".repeat(4097)),
            "[\"a\",\"file\",1]\nx".to_string(), "{}\nx".to_string()] {
            assert!(store.write_recovery_utf8(packet.as_bytes()).is_err());
        }
        let mut invalid = format!("{meta}\n").into_bytes();
        invalid.push(0xff);
        assert!(store.write_recovery_utf8(&invalid).is_err());
        invalid.pop();
        invalid.resize(invalid.len() + 64 * 1024 * 1024 + 1, 0);
        assert!(store.write_recovery_utf8(&invalid).is_err());
        assert_eq!(store.read_data("recovery-tab-a_1-2").unwrap(), expected);
        assert_eq!(fs::read_dir(root.path()).unwrap().count(), 1);
    }

    #[test]
    fn malformed_state_is_reported_and_preserved() {
        let root = tempfile::tempdir().unwrap();
        let store = DesktopStorage::new(root.path().to_owned()).unwrap();
        fs::write(root.path().join("settings.json"), b"{broken").unwrap();
        assert!(store.read_data("settings").unwrap_err().starts_with("DataError:"));
        assert_eq!(fs::read(root.path().join("settings.json")).unwrap(), b"{broken");
    }

    #[cfg(unix)]
    #[test]
    fn replacing_selected_path_with_symlink_does_not_expand_access() {
        let root = tempfile::tempdir().unwrap();
        let files = tempfile::tempdir().unwrap();
        let chosen = files.path().join("selected");
        let other = files.path().join("other");
        fs::write(&chosen, b"selected").unwrap();
        fs::write(&other, b"private").unwrap();
        let store = DesktopStorage::new(root.path().to_owned()).unwrap();
        store.grant_selected(&chosen, true).unwrap();
        fs::remove_file(&chosen).unwrap();
        std::os::unix::fs::symlink(&other, &chosen).unwrap();
        assert!(store.read_file(&chosen).is_err());
        assert!(store.write_file(&chosen, b"denied").is_err());
        assert_eq!(fs::read(other).unwrap(), b"private");
    }
}
