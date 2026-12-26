// A dedicated catalog, never included in settings backup or project recovery.
// Only host code holds the Tauri bridge. No package path reaches the filesystem.
use serde_json::Value;
use std::{fs, io::{Read, Seek, Write}, path::Path};
use tauri::Manager;

const MAX_BYTES: usize = 32 * 1024 * 1024;
const FILE: &str = "plugins-v1.json";

fn read(root: &Path) -> Result<Option<Value>, String> {
    let path = root.join(FILE);
    match fs::symlink_metadata(&path) {
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Ok(info) if info.is_file() && info.len() <= MAX_BYTES as u64 => (),
        _ => return Err("storage".into()),
    }
    let mut data = Vec::new();
    fs::File::open(path).and_then(|file| file.take(MAX_BYTES as u64 + 1).read_to_end(&mut data))
        .map_err(|_| "storage")?;
    if data.len() > MAX_BYTES { return Err("limit".into()); }
    let catalog: Value = serde_json::from_slice(&data).map_err(|_| "storage")?;
    if !catalog.is_object() { return Err("storage".into()); }
    Ok(Some(catalog))
}

fn commit(root: &Path, expected: &str, next: Value) -> Result<(), String> {
    let data = serde_json::to_vec(&next).map_err(|_| "storage")?;
    if data.len() > MAX_BYTES { return Err("limit".into()); }
    let mut staged = tempfile::NamedTempFile::new_in(root).map_err(|_| "storage")?;
    staged.write_all(&data).and_then(|_| staged.as_file().sync_all()).map_err(|_| "storage")?;
    let mut check = Vec::new();
    staged.rewind().and_then(|_| staged.read_to_end(&mut check)).map_err(|_| "storage")?;
    if check != data { return Err("storage".into()); }
    // OS releases the lock on process exit. Ignore abandoned temporary files.
    let guard = fs::OpenOptions::new().create(true).truncate(false).write(true)
        .open(root.join("plugins-v1.lock")).map_err(|_| "storage")?;
    guard.try_lock().map_err(|_| "conflict")?;
    let current = read(root)?;
    let (token, generation) = match current {
        None => ("", 0),
        Some(ref c) => (c["token"].as_str().ok_or("storage")?, c["generation"].as_u64().ok_or("storage")?),
    };
    let nonce = next["token"].as_str().ok_or("storage")?;
    if token != expected || nonce == token || nonce.len() != 32
        || !nonce.bytes().all(|c| c.is_ascii_hexdigit())
        || generation >= 9_007_199_254_740_991 || next["generation"].as_u64() != Some(generation + 1) {
        return Err("conflict".into());
    }
    staged.persist(root.join(FILE)).map_err(|_| "storage")?;
    #[cfg(unix)]
    fs::File::open(root).and_then(|dir| dir.sync_all()).map_err(|_| "storage")?;
    Ok(())
}

#[tauri::command]
pub async fn read_plugin_catalog(app: tauri::AppHandle) -> Result<Option<Value>, String> {
    let root = app.path().app_data_dir().map_err(|_| "storage")?;
    tauri::async_runtime::spawn_blocking(move || read(&root)).await.map_err(|_| "storage")?
}

#[tauri::command]
pub async fn commit_plugin_catalog(app: tauri::AppHandle, expected: String, next: Value) -> Result<(), String> {
    let root = app.path().app_data_dir().map_err(|_| "storage")?;
    tauri::async_runtime::spawn_blocking(move || commit(&root, &expected, next)).await.map_err(|_| "storage")?
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn interrupted_or_competing_writes_preserve_the_committed_catalog() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path();
        let token = "1".repeat(32);
        let first = json!({"generation":1,"token":token,"records":[]});
        commit(root, "", first.clone()).unwrap();
        fs::write(root.join(".tmp-interrupted"), b"{").unwrap();
        let next = json!({"generation":2,"token":"2".repeat(32),"records":[]});
        assert_eq!(commit(root, "", next.clone()).unwrap_err(), "conflict");
        assert_eq!(read(root).unwrap(), Some(first));
        commit(root, &token, next.clone()).unwrap();
        assert_eq!(read(root).unwrap(), Some(next));
        fs::write(root.join(FILE), b"{").unwrap();
        assert!(read(root).is_err());
        assert!(commit(root, "", json!({})).is_err());
        assert_eq!(fs::read(root.join(FILE)).unwrap(), b"{");
    }
}
