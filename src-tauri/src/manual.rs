//! Full English help ships inside the application. Other editions are data
//! authenticated by the same executable, including on every offline read.
use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::{collections::HashMap, fs, io::Read, path::PathBuf, time::Duration};
use tauri::{ipc::Response, Manager};

const VERSION: &str = env!("CARGO_PKG_VERSION");
const MAX_BYTES: usize = 24 * 1024 * 1024;

fn digest(bytes: &[u8]) -> String {
    Sha256::digest(bytes).iter().map(|byte| format!("{byte:02x}")).collect()
}

#[derive(Deserialize)]
struct Manifest {
    version: String,
    editions: HashMap<String, Pin>,
}

#[derive(Clone, Deserialize)]
struct Pin {
    bytes: usize,
    sha256: String,
}

#[derive(Clone)]
struct Edition {
    pin: Pin,
    path: PathBuf,
    url: String,
}

impl Edition {
    fn from_manifest(bytes: &[u8], root: PathBuf, language: &str) -> Option<Self> {
        let mut manifest: Manifest = serde_json::from_slice(bytes).ok()?;
        if manifest.version != VERSION || language.len() != 2 || !language.bytes().all(|c| c.is_ascii_lowercase()) {
            return None;
        }
        let pin = manifest.editions.remove(language)?;
        if !(1..=MAX_BYTES).contains(&pin.bytes) || pin.sha256.len() != 64 {
            return None;
        }
        // One slot per language. Never replace a previous edition until the
        // complete new edition has passed verification.
        let file = format!("manual-{language}.html");
        Some(Self {
            pin,
            path: root.join("manuals").join(&file),
            url: format!("https://github.com/gitalexcampos/oficina-cam/releases/download/v{VERSION}/{file}"),
        })
    }

    fn installed(app: &tauri::AppHandle, language: &str) -> Option<Self> {
        let manifest = app.asset_resolver().get("manual-editions.json".into())?;
        Self::from_manifest(manifest.bytes(), app.path().app_local_data_dir().ok()?, language)
    }

    fn verify(&self, bytes: &[u8]) -> bool {
        bytes.len() == self.pin.bytes && digest(bytes) == self.pin.sha256
    }

    fn cached(&self) -> Option<Vec<u8>> {
        let parent = self.path.parent()?;
        if !parent.symlink_metadata().ok()?.is_dir() || !self.path.symlink_metadata().ok()?.is_file() {
            return None;
        }
        let file = fs::File::open(&self.path).ok()?;
        if file.metadata().ok()?.len() != self.pin.bytes as u64 {
            return None;
        }
        let mut bytes = Vec::with_capacity(self.pin.bytes);
        file.take(self.pin.bytes as u64 + 1).read_to_end(&mut bytes).ok()?;
        self.verify(&bytes).then_some(bytes)
    }

    fn store(&self, bytes: &[u8]) -> Option<()> {
        if !self.verify(bytes) {
            return None;
        }
        let parent = self.path.parent()?;
        fs::create_dir_all(parent).ok()?;
        if !parent.symlink_metadata().ok()?.is_dir() || self.path.symlink_metadata().is_ok_and(|m| !m.is_file()) {
            return None;
        }
        super::storage::atomic_write(&self.path, bytes).ok()
    }
}

fn release_host(url: &reqwest::Url) -> bool {
    url.scheme() == "https" && url.port().is_none() && url.username().is_empty() && url.password().is_none()
        && matches!(url.host_str(), Some("release-assets.githubusercontent.com" | "objects.githubusercontent.com"))
}

async fn download(edition: &Edition) -> Option<Vec<u8>> {
    if rustls::crypto::CryptoProvider::get_default().is_none() {
        #[allow(deprecated)]
        let _ = rustls::crypto::ring::default_provider().install_default();
    }
    let redirects = reqwest::redirect::Policy::custom(|attempt| {
        if attempt.previous().len() <= 3 && release_host(attempt.url()) {
            attempt.follow()
        } else {
            attempt.stop()
        }
    });
    let client = reqwest::Client::builder().https_only(true).redirect(redirects)
        .connect_timeout(Duration::from_secs(10)).timeout(Duration::from_secs(90))
        .build().ok()?;
    let limit = edition.pin.bytes;
    let mut response = client.get(&edition.url).header("accept-encoding", "identity").send().await.ok()?;
    if response.status() != reqwest::StatusCode::OK || response.content_length().is_some_and(|n| n != limit as u64) {
        return None;
    }
    let mut bytes = Vec::with_capacity(limit);
    while let Some(chunk) = response.chunk().await.ok()? {
        if chunk.len() > limit - bytes.len() {
            return None;
        }
        bytes.extend_from_slice(&chunk);
    }
    Some(bytes)
}

async fn read_verified(edition: Edition) -> Option<Vec<u8>> {
    tauri::async_runtime::spawn_blocking(move || edition.cached()).await.ok()?
}

// Only a boolean crosses IPC at startup. Transfer the actual bytes on demand,
// after rechecking them in the same read that supplies the sandbox.
#[tauri::command]
pub async fn prepare_manual(app: tauri::AppHandle, language: String, online: bool) -> bool {
    let Some(edition) = Edition::installed(&app, &language) else { return false };
    if read_verified(edition.clone()).await.is_some() {
        return true;
    }
    if !online {
        return false;
    }
    let Some(bytes) = download(&edition).await else { return false };
    tauri::async_runtime::spawn_blocking(move || edition.store(&bytes).is_some()).await.unwrap_or(false)
}

#[tauri::command]
pub async fn read_manual(app: tauri::AppHandle, language: String) -> Result<Response, ()> {
    let edition = Edition::installed(&app, &language).ok_or(())?;
    read_verified(edition).await.map(Response::new).ok_or(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn manifest(bytes: &[u8]) -> Vec<u8> {
        serde_json::to_vec(&json!({"version":VERSION,"editions":{"pt":{
            "bytes":bytes.len(),"sha256":digest(bytes)
        }}})).unwrap()
    }

    #[test]
    fn only_the_current_release_and_requested_edition_are_accepted() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().to_path_buf();
        let pins = manifest(b"edition");
        for language in ["en", "ru", "fr", "PT", "pt/../pt", "pt.html", "https://example.org"] {
            assert!(Edition::from_manifest(&pins, root.clone(), language).is_none());
        }
        let old = String::from_utf8(pins.clone()).unwrap().replace(VERSION, "0.0.1");
        assert!(Edition::from_manifest(old.as_bytes(), root.clone(), "pt").is_none());
        let edition = Edition::from_manifest(&pins, root, "pt").unwrap();
        assert_eq!(edition.url, format!("https://github.com/gitalexcampos/oficina-cam/releases/download/v{VERSION}/manual-pt.html"));
        assert!(release_host(&"https://release-assets.githubusercontent.com/asset?signature=test".parse().unwrap()));
        for url in ["http://release-assets.githubusercontent.com/a", "https://objects.githubusercontent.com.example.org/a",
                    "https://user@objects.githubusercontent.com", "https://objects.githubusercontent.com:444/a", "https://127.0.0.1"] {
            assert!(!release_host(&url.parse().unwrap()));
        }
    }

    #[test]
    fn corrupt_or_incomplete_updates_never_replace_a_valid_offline_copy() {
        let dir = tempfile::tempdir().unwrap();
        let open = |data| Edition::from_manifest(&manifest(data), dir.path().to_path_buf(), "pt").unwrap();
        let previous = open(b"previous");
        assert!(previous.cached().is_none());
        previous.store(b"previous").unwrap();
        let current = open(b"verified");
        assert!(current.cached().is_none());
        for bad in [b"partial".as_slice(), b"tampered", b"verified+extra", b"<script>"] {
            assert!(current.store(bad).is_none());
            assert_eq!(previous.cached().unwrap(), b"previous");
        }
        current.store(b"verified").unwrap();
        assert_eq!(open(b"verified").cached().unwrap(), b"verified");
        assert!(previous.cached().is_none());
        fs::write(&current.path, b"tampered").unwrap();
        assert!(current.cached().is_none());
        current.store(b"verified").unwrap();
        assert_eq!(current.cached().unwrap(), b"verified");
    }
}
