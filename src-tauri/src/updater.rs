use serde::Serialize;
use std::sync::{atomic::{AtomicBool, AtomicU64, Ordering}, Mutex};
use std::time::{Duration, Instant};
use tauri::{Emitter, Manager, State};
use tauri_plugin_updater::{Update, UpdaterExt};

const ENDPOINT: &str = "https://github.com/gitalexcampos/oficina-cam/releases/latest/download/latest.json";
const RELEASE_PREFIX: &str = "/gitalexcampos/oficina-cam/releases/download/";
const CHECK_LIFETIME: Duration = Duration::from_secs(20 * 60);

struct PendingUpdate { update: Update, token: String, checked: Instant }

#[derive(Default)]
pub struct UpdateState {
    pending: Mutex<Option<PendingUpdate>>,
    generation: AtomicU64,
    busy: AtomicBool,
    pub installing: AtomicBool,
    installed: AtomicBool,
}

// Release the operation even when a request, download or signature check fails.
struct FlagGuard<'a>(&'a AtomicBool);
impl Drop for FlagGuard<'_> {
    fn drop(&mut self) { self.0.store(false, Ordering::SeqCst); }
}

fn begin(flag: &AtomicBool) -> Result<FlagGuard<'_>, String> {
    flag.compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .map_err(|_| "UPDATE_BUSY: Uma atualização já está em andamento.".to_owned())?;
    Ok(FlagGuard(flag))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VersionInfo {
    current_version: String,
    // Tauri cannot distinguish iframe IPC origins on Linux. Keep remote
    // forms in the system browser there; never grant remote capabilities.
    can_embed_remote_forms: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInfo {
    current_version: String,
    available: bool,
    version: Option<String>,
    notes: Option<String>,
    token: Option<String>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct Progress { stage: &'static str, downloaded: u64, total: Option<u64> }

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Installed { installed: bool, restart_required: bool }

fn trusted_asset(url: &tauri::Url, version: &str) -> bool {
    let prefix = format!("{RELEASE_PREFIX}v{version}/Oficina-CAM_{version}_");
    url.scheme() == "https" && url.host_str() == Some("github.com")
        && url.port().is_none() && url.username().is_empty() && url.password().is_none()
        && url.query().is_none() && url.fragment().is_none()
        && url.path().strip_prefix(&prefix).is_some_and(|file| {
            !file.contains('/') && !file.contains('%') && [
                "windows-x64.exe", "windows-x64.msi", "linux-x64.AppImage", "linux-x64.deb",
                "macos-arm64.app.tar.gz", "macos-x64.app.tar.gz",
            ].contains(&file)
        })
}

fn progress(app: &tauri::AppHandle, stage: &'static str, downloaded: u64, total: Option<u64>) {
    let _ = app.emit_to("main", "desktop-update-progress", Progress { stage, downloaded, total });
}

fn matches_selection(expected_token: &str, expected_version: &str, token: &str, version: &str, age: Duration) -> bool {
    !token.is_empty() && expected_token == token && expected_version == version && age <= CHECK_LIFETIME
}

#[tauri::command]
pub fn desktop_update_info(app: tauri::AppHandle) -> VersionInfo {
    VersionInfo { current_version: app.package_info().version.to_string(), can_embed_remote_forms: cfg!(any(target_os = "windows", target_os = "macos")) }
}

#[tauri::command]
pub async fn check_desktop_update(app: tauri::AppHandle, state: State<'_, UpdateState>) -> Result<UpdateInfo, String> {
    let _busy = begin(&state.busy)?;
    *state.pending.lock().map_err(|_| "UPDATE_STATE: Falha ao acessar a atualização.")? = None;
    // The renderer cannot supply endpoints, signatures, keys or installer URLs.
    let updater = app.updater_builder().endpoints(vec![ENDPOINT.parse().map_err(|_| "UPDATE_ENDPOINT")?])
        .map_err(|e| format!("UPDATE_CHECK: {e}"))?
        .timeout(Duration::from_secs(20)).build().map_err(|e| format!("UPDATE_CHECK: {e}"))?;
    let found = updater.check().await.map_err(|e| format!("UPDATE_CHECK: {e}"))?;
    let current_version = app.package_info().version.to_string();
    match found {
        Some(update) => {
            if !trusted_asset(&update.download_url, &update.version) {
                return Err("UPDATE_SOURCE: O instalador não pertence ao release oficial do Oficina CAM.".to_owned());
            }
            let token = state.generation.fetch_add(1, Ordering::SeqCst).wrapping_add(1).to_string();
            let info = UpdateInfo { current_version, available: true, version: Some(update.version.clone()),
                notes: update.body.as_ref().map(|body| body.chars().take(12_000).collect()), token: Some(token.clone()) };
            *state.pending.lock().map_err(|_| "UPDATE_STATE: Falha ao acessar a atualização.")? =
                Some(PendingUpdate { update, token, checked: Instant::now() });
            Ok(info)
        }
        None => Ok(UpdateInfo { current_version, available: false, version: None, notes: None, token: None }),
    }
}

#[tauri::command]
pub async fn install_desktop_update(app: tauri::AppHandle, state: State<'_, UpdateState>, token: String, version: String) -> Result<Installed, String> {
    let _busy = begin(&state.busy)?;
    let pending = state.pending.lock().map_err(|_| "UPDATE_STATE: Falha ao acessar a atualização.")?
        .take().ok_or("UPDATE_STALE: Verifique novamente se há uma atualização.")?;
    if !matches_selection(&pending.token, &pending.update.version, &token, &version, pending.checked.elapsed()) {
        return Err("UPDATE_STALE: Verifique novamente se há uma atualização.".to_owned());
    }
    let _installing = begin(&state.installing)?;
    let mut update = pending.update;
    update.timeout = Some(Duration::from_secs(600));
    let mut downloaded = 0_u64;
    let bytes = update.download(|chunk, total| {
        downloaded = downloaded.saturating_add(chunk as u64);
        progress(&app, "downloading", downloaded, total);
    }, || progress(&app, "verifying", 0, None)).await.map_err(|e| format!("UPDATE_DOWNLOAD: {e}"))?;
    // download() verifies the signed bytes and the signed version before any
    // installer is run. install() verifies again. The plugin cannot skip this.
    progress(&app, "installing", bytes.len() as u64, Some(bytes.len() as u64));
    app.state::<crate::NativeState>().allow_exit.store(true, Ordering::SeqCst);
    let installed = tauri::async_runtime::spawn_blocking(move || update.install(bytes)).await;
    match installed {
        Ok(Ok(())) => {
            state.installed.store(true, Ordering::SeqCst);
            progress(&app, "installed", 0, None);
            Ok(Installed { installed: true, restart_required: true })
        }
        failed => {
            app.state::<crate::NativeState>().allow_exit.store(false, Ordering::SeqCst);
            Err(format!("UPDATE_INSTALL: {failed:?}"))
        }
    }
}

#[tauri::command]
pub fn restart_desktop_after_update(app: tauri::AppHandle, state: State<'_, UpdateState>) -> Result<(), String> {
    if !state.installed.load(Ordering::SeqCst) { return Err("UPDATE_STATE: Nenhuma atualização foi instalada.".to_owned()); }
    app.state::<crate::NativeState>().allow_exit.store(true, Ordering::SeqCst);
    app.restart();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_exact_official_release_artifacts_are_accepted() {
        for file in ["windows-x64.exe", "windows-x64.msi", "linux-x64.AppImage", "linux-x64.deb", "macos-arm64.app.tar.gz", "macos-x64.app.tar.gz"] {
            let url = format!("https://github.com{RELEASE_PREFIX}v0.85.0/Oficina-CAM_0.85.0_{file}");
            assert!(trusted_asset(&url.parse().unwrap(), "0.85.0"));
        }
        for url in [
            "http://github.com/gitalexcampos/oficina-cam/releases/download/v0.85.0/Oficina-CAM_0.85.0_windows-x64.exe",
            "https://github.com/other/oficina-cam/releases/download/v0.85.0/Oficina-CAM_0.85.0_windows-x64.exe",
            "https://github.com/gitalexcampos/oficina-cam/releases/download/v0.84.0/Oficina-CAM_0.84.0_windows-x64.exe",
            "https://github.com/gitalexcampos/oficina-cam/releases/download/v0.85.0/Oficina-CAM_0.85.0_windows-x64.exe?extra=1",
            "https://user@github.com/gitalexcampos/oficina-cam/releases/download/v0.85.0/Oficina-CAM_0.85.0_windows-x64.exe",
            "https://github.com.evil.test/gitalexcampos/oficina-cam/releases/download/v0.85.0/Oficina-CAM_0.85.0_windows-x64.exe",
        ] { assert!(!trusted_asset(&url.parse().unwrap(), "0.85.0"), "{url}"); }
    }

    #[test]
    fn concurrent_operations_are_rejected_and_error_paths_unlock() {
        let flag = AtomicBool::new(false);
        let guard = begin(&flag).unwrap();
        assert!(begin(&flag).is_err());
        drop(guard);
        assert!(begin(&flag).is_ok());
    }

    #[test]
    fn install_selection_rejects_stale_tokens_versions_and_expired_checks() {
        assert!(matches_selection("7", "0.85.0", "7", "0.85.0", Duration::ZERO));
        assert!(!matches_selection("7", "0.85.0", "6", "0.85.0", Duration::ZERO));
        assert!(!matches_selection("7", "0.85.0", "7", "0.86.0", Duration::ZERO));
        assert!(!matches_selection("", "0.85.0", "", "0.85.0", Duration::ZERO));
        assert!(!matches_selection("7", "0.85.0", "7", "0.85.0", CHECK_LIFETIME + Duration::from_secs(1)));
    }
}
