mod storage;
mod manual;
mod plugin_catalog;
mod plugin_directory;
mod plugin_object;
mod updater;
mod solidcraft;
mod mcp;
mod agent_chat;
#[cfg(unix)]
pub use mcp_clients::panel_watchdog;
mod mcp_bridge;
mod mcp_clients;
pub use mcp_bridge::mcp_bridge;
mod project_launch;
mod gcode_batch;

use base64::{engine::general_purpose::STANDARD, Engine};
use serde::Serialize;
use serde_json::Value;
use std::{path::{Path, PathBuf}, sync::atomic::{AtomicBool, Ordering}, time::UNIX_EPOCH};
use storage::{error, io_error, path_string, DesktopStorage, MAX_FILE_BYTES};
use tauri::{Emitter, Manager, State};
use project_launch::{project_argument, ProjectLaunches};

struct NativeState {
    storage: DesktopStorage,
    ready: AtomicBool,
    allow_exit: AtomicBool,
}

#[derive(Serialize)]
struct SelectedFile { path: String, name: String }

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct FileContents { bytes_base64: String, name: String, last_modified: u64 }

// Same locale order for the file filters, titles and unsaved-work dialog.
type DialogLabels = [&'static str; 10];

fn dialog_text(language: Option<&str>, [en, pt, es, de, it, fr, ru, tr, pl, zh_tw]: DialogLabels) -> &'static str {
    match language {
        Some("pt") => pt,
        Some("es") => es,
        Some("de") => de,
        Some("it") => it,
        Some("fr") => fr,
        Some("ru") => ru,
        Some("tr") => tr,
        Some("pl") => pl,
        Some("zh-TW") => zh_tw,
        _ => en,
    }
}

fn file_title(language: Option<&str>, label: &str, save: bool) -> String {
    let action = if save {
        dialog_text(language, ["Save", "Salvar", "Guardar", "speichern", "Salva", "Enregistrer", "Сохранить", "kaydet", "Zapisz", "儲存"])
    } else {
        dialog_text(language, ["Open", "Abrir", "Abrir", "öffnen", "Apri", "Ouvrir", "Открыть", "aç", "Otwórz", "開啟"])
    };
    // The Russian and Polish filters use the nominative, the verb in the title takes the accusative.
    let label = match (language, label) {
        (Some("ru"), "карта высот PNG") => "карту высот PNG",
        (Some("ru"), "программа ЧПУ") => "программу ЧПУ",
        (Some("ru"), "библиотека инструментов") => "библиотеку инструментов",
        (Some("pl"), "mapa wysokości PNG") => "mapę wysokości PNG",
        (Some("pl"), "biblioteka narzędzi") => "bibliotekę narzędzi",
        _ => label,
    };
    if matches!(language, Some("de" | "tr")) { format!("{label} {action}") }
    // Chinese runs words together; keep a space only before a Latin label such as "CAD 模型".
    else if language == Some("zh-TW") && !label.starts_with(|c: char| c.is_ascii_alphanumeric()) { format!("{action}{label}") }
    else { format!("{action} {label}") }
}

fn file_kind(kind: &str, language: Option<&str>) -> Result<(&'static str, &'static [&'static str]), String> {
    let (labels, extensions): (DialogLabels, &'static [&'static str]) = match kind {
        "model" => (["CAD model", "Modelo CAD", "Modelo CAD", "CAD-Modell", "modello CAD", "modèle CAO", "модель CAD", "CAD modeli", "model CAD", "CAD 模型"], &["stl", "step", "stp", "ste", "igs", "iges", "obj", "dxf", "svg", "png", "jpg", "jpeg"]),
        "step" => (["STEP model", "Modelo STEP", "Modelo STEP", "STEP-Modell", "modello STEP", "modèle STEP", "модель STEP", "STEP modeli", "model STEP", "STEP 模型"], &["step", "stp", "ste"]),
        "stl" => (["STL model", "Modelo STL", "Modelo STL", "STL-Modell", "modello STL", "modèle STL", "модель STL", "STL modeli", "model STL", "STL 模型"], &["stl"]),
        "png" => (["PNG height map", "Mapa de alturas PNG", "Mapa de alturas PNG", "PNG-Höhenkarte", "mappa delle altezze PNG", "carte de hauteur PNG", "карта высот PNG", "PNG yükseklik haritası", "mapa wysokości PNG", "PNG 高度圖"], &["png"]),
        "project" => (["Oficina CAM project", "projeto do Oficina CAM", "proyecto de Oficina CAM", "Oficina CAM-Projekt", "progetto di Oficina CAM", "projet Oficina CAM", "проект Oficina CAM", "Oficina CAM projesi", "projekt Oficina CAM", "Oficina CAM 專案"], &["ofcam", "json"]),
        "gcode" => (["CNC program", "programa CNC", "programa CNC", "CNC-Programm", "programma CNC", "programme CNC", "программа ЧПУ", "CNC programı", "program CNC", "CNC 程式"], &["tap", "nc", "ngc", "gcode"]),
        "fixtures" => (["fixtures", "fixadores", "fijaciones", "Spannmittel", "fissaggi", "fixations",
            "крепления", "bağlama elemanları", "mocowania", "夾具"], &["json"]),
        "ofmachine" => (["3D machine", "máquina 3D", "máquina 3D", "3D-Maschine", "macchina 3D", "machine 3D", "3D-станок", "3B tezgâh", "maszyna 3D", "3D 機台"], &["ofmachine"]),
        "ofpost" => (["post-processor", "pós-processador", "posprocesador", "Postprozessor", "post-processore", "post-processeur", "постпроцессор", "Post işlemci", "postprocesor", "後處理器"], &["ofpost"]),
        "cps" => (["CPS source", "código CPS", "código CPS", "CPS-Quelltext", "sorgente CPS", "code source CPS", "исходный код CPS", "CPS kaynak kodu", "kod źródłowy CPS", "CPS 原始碼"], &["cps"]),
        "tools" => (["tool library", "biblioteca de ferramentas", "biblioteca de herramientas", "Werkzeugbibliothek", "libreria utensili", "bibliothèque d’outils", "библиотека инструментов", "Takım kütüphanesi", "biblioteka narzędzi", "刀具庫"], &["json"]),
        "presets" => (["machining presets", "presets de usinagem", "ajustes predefinidos de mecanizado", "Bearbeitungsvoreinstellungen", "preimpostazioni di lavorazione", "préréglages d’usinage", "наборы параметров обработки", "İşleme ön ayarları", "presety obróbki", "切削參數組"], &["json"]),
        "export" => (["Oficina CAM file", "arquivo do Oficina CAM", "archivo de Oficina CAM", "Oficina CAM-Datei", "file di Oficina CAM", "fichier Oficina CAM", "файл Oficina CAM", "Oficina CAM dosyası", "plik Oficina CAM", "Oficina CAM 檔案"], &["stl", "tap", "ofcam", "json"]),
        _ => return Err(error("DataError", "Tipo de arquivo inválido.")),
    };
    Ok((dialog_text(language, labels), extensions))
}

// Import both formats through the same library dialog. Saving must keep
// the distinct filters for editable .ofpost profiles and original scripts.
fn open_file_kind(kind: &str, language: Option<&str>) -> Result<(&'static str, &'static [&'static str]), String> {
    let (label, extensions) = file_kind(kind, language)?;
    Ok((label, if kind == "ofpost" { &["ofpost", "cps"] } else { extensions }))
}

fn selected_file(path: &Path) -> Result<SelectedFile, String> {
    let name = path.file_name().and_then(|n| n.to_str())
        .ok_or_else(|| error("DataError", "Nome de arquivo inválido."))?.to_owned();
    Ok(SelectedFile { path: path_string(path)?, name })
}

fn suggested_filename(name: &str) -> String {
    name.rsplit(['/', '\\']).next().unwrap_or("projeto.ofcam")
        .chars().filter(|c| !c.is_control()).take(240).collect()
}

#[tauri::command]
async fn pick_open(kind: String, language: Option<String>, state: State<'_, NativeState>) -> Result<Option<SelectedFile>, String> {
    let (label, extensions) = open_file_kind(&kind, language.as_deref())?;
    let selected = rfd::AsyncFileDialog::new().set_title(file_title(language.as_deref(), label, false))
        .add_filter(label, extensions).pick_file().await;
    match selected {
        Some(file) => {
            let path = state.storage.grant_selected(file.path(), kind == "project")?;
            Ok(Some(selected_file(&path)?))
        }
        None => Ok(None),
    }
}

#[tauri::command]
async fn pick_save(kind: String, suggested_name: String, language: Option<String>, state: State<'_, NativeState>) -> Result<Option<SelectedFile>, String> {
    let (label, extensions) = file_kind(&kind, language.as_deref())?;
    let name = suggested_filename(&suggested_name);
    let dialog = rfd::AsyncFileDialog::new().set_title(file_title(language.as_deref(), label, true));
    // Keep a custom NC dialect's extension (e.g. .mpf) in the save dialog.
    let dialog = match name.rsplit_once('.') {
        Some((_, ext)) if kind == "gcode" && (1..=8).contains(&ext.len())
            && ext.bytes().all(|b| b.is_ascii_alphanumeric()) && !extensions.contains(&ext) =>
            dialog.add_filter(label, &[ext]),
        _ => dialog.add_filter(label, extensions),
    };
    let selected = dialog.set_file_name(name).save_file().await;
    match selected {
        Some(file) => {
            let path = state.storage.grant_selected(file.path(), true)?;
            Ok(Some(selected_file(&path)?))
        }
        None => Ok(None),
    }
}

#[tauri::command]
async fn read_file(path: String, state: State<'_, NativeState>) -> Result<FileContents, String> {
    let (bytes, metadata) = state.storage.read_file(Path::new(&path))?;
    let last_modified = metadata.modified().ok().and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map(|duration| duration.as_millis().min(u64::MAX as u128) as u64).unwrap_or(0);
    Ok(FileContents { bytes_base64: STANDARD.encode(bytes), name: selected_file(Path::new(&path))?.name, last_modified })
}

#[tauri::command]
async fn write_file(path: String, bytes_base64: String, state: State<'_, NativeState>) -> Result<(), String> {
    if bytes_base64.len() > MAX_FILE_BYTES.div_ceil(3) * 4 {
        return Err(error("DataError", "O arquivo excede 256 MB."));
    }
    let bytes = STANDARD.decode(bytes_base64).map_err(|e| error("DataError", e))?;
    state.storage.write_file(Path::new(&path), &bytes)
}

#[tauri::command]
async fn read_app_data(key: String, state: State<'_, NativeState>) -> Result<Value, String> {
    state.storage.read_data(&key)
}

#[tauri::command]
async fn write_app_data(key: String, value: Value, state: State<'_, NativeState>) -> Result<(), String> {
    state.storage.write_data(&key, &value)
}

#[tauri::command]
async fn write_recovery_chunk(request: tauri::ipc::Request<'_>, state: State<'_, NativeState>) -> Result<u32, String> {
    match request.body() {
        tauri::ipc::InvokeBody::Raw(packet) => state.storage.write_recovery_chunk(packet),
        _ => Err(error("DataError", "Cópia de recuperação inválida.")),
    }
}

fn external_url(url: &str) -> Result<tauri::Url, String> {
    let parsed = tauri::Url::parse(url).map_err(|_| error("DataError", "Endereço inválido."))?;
    if parsed.scheme() != "https" || parsed.host_str().is_none() || !parsed.username().is_empty() || parsed.password().is_some() {
        return Err(error("NotAllowedError", "Somente páginas HTTPS podem ser abertas no navegador externo."));
    }
    Ok(parsed)
}

#[tauri::command]
async fn open_external(url: String) -> Result<(), String> {
    let parsed = external_url(&url)?;
    open::that_detached(parsed.as_str()).map_err(io_error)
}

#[tauri::command]
fn desktop_ready(request: tauri::ipc::Request<'_>, state: State<'_, NativeState>) -> Option<&'static str> {
    state.ready.store(true, Ordering::SeqCst);
    // WebView2's custom protocol carries raw bytes. The postMessage fallback
    // omits this protocol header and would serialize every byte individually.
    (cfg!(target_os = "windows") && request.headers().contains_key("tauri-callback")).then_some("recovery-chunks-v1")
}

#[tauri::command]
fn take_project_launches(launches: State<'_, ProjectLaunches>, state: State<'_, NativeState>) -> Vec<Result<SelectedFile, String>> {
    launches.take().into_iter().map(|path| {
        if !std::fs::metadata(&path).map_err(io_error)?.is_file() {
            return Err(error("DataError", "Selecione um arquivo de projeto .ofcam."));
        }
        let path = state.storage.grant_selected(&path, true)?;
        selected_file(&path)
    }).collect()
}

fn notify_project_launch(app: &tauri::AppHandle, paths: impl IntoIterator<Item = PathBuf>) {
    if app.state::<ProjectLaunches>().extend(paths) {
        let _ = app.emit_to("main", "desktop-project-launch", ());
    }
}

fn close_prompt(language: Option<&str>) -> (&'static str, &'static str) {
    let title = dialog_text(language, [
        "Close Oficina CAM?", "Fechar Oficina CAM?", "¿Cerrar Oficina CAM?",
        "Oficina CAM schließen?", "Chiudere Oficina CAM?", "Fermer Oficina CAM ?",
        "Закрыть Oficina CAM?",
        "Oficina CAM kapatılsın mı?",
        "Zamknąć Oficina CAM?",
        "要關閉 Oficina CAM 嗎？",
    ]);
    let description = dialog_text(language, [
        "You have unsaved changes. Close Oficina CAM without saving them?",
        "Há alterações que ainda não foram salvas. Deseja fechar o Oficina CAM sem salvar essas alterações?",
        "Tiene cambios sin guardar. ¿Quiere cerrar Oficina CAM sin guardarlos?",
        "Es gibt ungespeicherte Änderungen. Möchten Sie Oficina CAM schließen, ohne die Änderungen zu speichern?",
        "Ci sono modifiche non salvate. Chiudere Oficina CAM senza salvarle?",
        "Des modifications n’ont pas été enregistrées. Fermer Oficina CAM sans les enregistrer ?",
        "Есть несохранённые изменения. Закрыть Oficina CAM без сохранения?",
        "Kaydedilmemiş değişiklikler var. Oficina CAM kaydetmeden kapatılsın mı?",
        "Masz niezapisane zmiany. Zamknąć Oficina CAM bez ich zapisywania?",
        "有尚未儲存的變更。確定不儲存就關閉 Oficina CAM 嗎？",
    ]);
    (title, description)
}

#[tauri::command]
async fn confirm_close(dirty: bool, language: Option<String>) -> Result<bool, String> {
    if !dirty { return Ok(true); }
    let (title, description) = close_prompt(language.as_deref());
    let answer = rfd::AsyncMessageDialog::new()
        .set_title(title)
        .set_description(description)
        .set_level(rfd::MessageLevel::Warning)
        .set_buttons(rfd::MessageButtons::YesNo)
        .show().await;
    Ok(answer == rfd::MessageDialogResult::Yes)
}

#[tauri::command]
fn close_window(app: tauri::AppHandle, state: State<'_, NativeState>) {
    state.allow_exit.store(true, Ordering::SeqCst);
    app.exit(0);
}

fn local_navigation(url: &tauri::Url) -> bool {
    match (url.scheme(), url.host_str()) {
        ("tauri", Some("localhost")) => true,
        ("http" | "https", Some("tauri.localhost")) => url.port().is_none(),
        _ => false,
    }
}

pub fn run() {
    let app = tauri::Builder::default()
        .manage(agent_chat::Chats::default())
        .manage(ProjectLaunches::default())
        .manage(gcode_batch::GcodeBatches::default())
        .plugin(tauri_plugin_single_instance::init(|app, args, cwd| {
            notify_project_launch(app, args.iter().skip(1).filter_map(|arg| project_argument(Path::new(arg), Some(Path::new(&cwd)))));
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            let storage = DesktopStorage::new(app.path().app_data_dir()?)
                .map_err(std::io::Error::other)?;
            app.manage(NativeState { storage, ready: AtomicBool::new(false), allow_exit: AtomicBool::new(false) });
            app.manage(updater::UpdateState::default());
            app.manage(solidcraft::SolidCraftState::default());
            app.manage(mcp::McpState::new(app.path().app_data_dir()?));
            mcp_clients::repair_on_startup(app.path().app_data_dir()?);
            let cwd = std::env::current_dir().ok();
            app.state::<ProjectLaunches>().extend(std::env::args_os().skip(1)
                .filter_map(|arg| project_argument(Path::new(&arg), cwd.as_deref())));
            let config = app.config().app.windows.first()
                .ok_or_else(|| std::io::Error::other("Configuração da janela principal ausente."))?.clone();
            tauri::WebviewWindowBuilder::from_config(app, &config)?
                .on_navigation(local_navigation)
                .on_new_window(|_, _| tauri::webview::NewWindowResponse::Deny)
                .build()?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![pick_open, pick_save, read_file, write_file,
            manual::prepare_manual, manual::read_manual,
            plugin_catalog::read_plugin_catalog, plugin_catalog::read_plugin_catalog_bytes, plugin_catalog::commit_plugin_catalog,
            plugin_directory::get_official_plugin,
            plugin_object::plugin_object, plugin_object::cancel_plugin_object,
            gcode_batch::begin_gcode_batch, gcode_batch::write_gcode_chunk, gcode_batch::end_gcode_batch,
            read_app_data, write_app_data, write_recovery_chunk, open_external, desktop_ready, take_project_launches, confirm_close, close_window,
            updater::desktop_update_info, updater::check_desktop_update, updater::install_desktop_update,
            updater::restart_desktop_after_update, solidcraft::solidcraft_status, solidcraft::solidcraft_export,
            solidcraft::solidcraft_machine_snapshot,
            mcp_clients::mcp_clients_status, mcp_clients::mcp_client_connect, mcp_clients::mcp_client_disconnect,
            agent_chat::models::model_list, agent_chat::models::model_save, agent_chat::models::model_remove,
            agent_chat::custom::command_load, agent_chat::custom::command_save,
            agent_chat::models::model_key, agent_chat::models::model_names,
            agent_chat::agent_list, agent_chat::agent_open, agent_chat::agent_send, agent_chat::agent_stop,
            agent_chat::agent_set_mode, agent_chat::agent_approve, agent_chat::agent_close,
            mcp::mcp_status, mcp::mcp_configure, mcp::mcp_rotate_token, mcp::mcp_claim, mcp::mcp_complete])
        .on_window_event(|window, event| {
            if window.label() != "main" { return; }
            if matches!(event, tauri::WindowEvent::Destroyed) {
                window.state::<agent_chat::Chats>().shutdown();
            }
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if window.state::<updater::UpdateState>().installing.load(Ordering::SeqCst) {
                    api.prevent_close();
                    return;
                }
                if let Some(state) = window.try_state::<NativeState>() {
                    if state.ready.load(Ordering::SeqCst) && !state.allow_exit.load(Ordering::SeqCst) {
                        api.prevent_close();
                        let _ = window.emit("desktop-close-requested", ());
                    }
                }
            }
        })
        .build(tauri::generate_context!())
        .expect("Não foi possível iniciar o Oficina CAM");
    app.run(|app, event| {
        if matches!(&event, tauri::RunEvent::Exit) {
            app.state::<agent_chat::Chats>().shutdown();
        }
        #[cfg(target_os = "macos")]
        if let tauri::RunEvent::Opened { urls } = &event {
            notify_project_launch(app, urls.iter().filter_map(|url| url.to_file_path().ok())
                .filter_map(|path| project_argument(&path, None)));
        }
        // macOS Quit/Cmd+Q goes through ExitRequested instead of CloseRequested.
        if let tauri::RunEvent::ExitRequested { api, .. } = event {
            if app.state::<updater::UpdateState>().installing.load(Ordering::SeqCst) {
                api.prevent_exit();
                return;
            }
            let state = app.state::<NativeState>();
            if state.ready.load(Ordering::SeqCst) && !state.allow_exit.load(Ordering::SeqCst)
                && app.get_webview_window("main").is_some() {
                api.prevent_exit();
                let _ = app.emit_to("main", "desktop-close-requested", ());
            }
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn external_links_never_launch_files_or_commands() {
        assert!(external_url("https://gitalexcampos.github.io/oficina-cam/").is_ok());
        for url in ["file:///C:/secret", "javascript:alert(1)", "cmd:/c", "http://localhost", "https://user:password@example.com"] {
            assert!(external_url(url).is_err(), "{url}");
        }
    }

    #[test]
    fn only_packaged_origin_can_navigate_privileged_window() {
        for url in ["tauri://localhost/index.html", "http://tauri.localhost/index.html", "https://tauri.localhost/"] {
            assert!(local_navigation(&tauri::Url::parse(url).unwrap()));
        }
        for url in ["https://example.com", "file:///tmp/project.html", "https://tauri.localhost.evil.test", "http://tauri.localhost:3000"] {
            assert!(!local_navigation(&tauri::Url::parse(url).unwrap()));
        }
    }

    #[test]
    fn russian_dialogs_preserve_extensions_and_localize_titles() {
        let ru = Some("ru");
        for (kind, noun) in [
            ("model", "модель CAD"), ("step", "модель STEP"), ("stl", "модель STL"),
            ("png", "карту высот PNG"), ("project", "проект Oficina CAM"),
            ("gcode", "программу ЧПУ"), ("tools", "библиотеку инструментов"),
            ("presets", "наборы параметров обработки"), ("export", "файл Oficina CAM"),
        ] {
            let (filter, extensions) = file_kind(kind, ru).unwrap();
            assert_eq!(extensions, file_kind(kind, None).unwrap().1);
            assert_eq!(file_title(ru, filter, false), format!("Открыть {noun}"));
            assert_eq!(file_title(ru, filter, true), format!("Сохранить {noun}"));
        }
        assert_eq!(file_kind("tools", ru).unwrap().0, "библиотека инструментов");
        assert_eq!(close_prompt(ru), (
            "Закрыть Oficina CAM?",
            "Есть несохранённые изменения. Закрыть Oficina CAM без сохранения?",
        ));
        assert_eq!(close_prompt(Some("unknown")), close_prompt(None));
    }

    #[test]
    fn turkish_file_dialogs() {
        let tr = Some("tr");
        assert_eq!(file_title(tr, file_kind("gcode", tr).unwrap().0, true), "CNC programı kaydet");
        assert_eq!(file_title(tr, file_kind("project", tr).unwrap().0, false), "Oficina CAM projesi aç");
        assert!(close_prompt(tr).1.contains("Kaydedilmemiş"));
    }

    #[test]
    fn polish_file_dialogs() {
        let pl = Some("pl");
        assert_eq!(file_title(pl, file_kind("gcode", pl).unwrap().0, true), "Zapisz program CNC");
        assert_eq!(file_title(pl, file_kind("tools", pl).unwrap().0, false), "Otwórz bibliotekę narzędzi");
        assert_eq!(file_kind("tools", pl).unwrap().0, "biblioteka narzędzi");
        assert!(close_prompt(pl).1.contains("niezapisane"));
    }

    #[test]
    fn traditional_chinese_file_dialogs() {
        let zh = Some("zh-TW");
        assert_eq!(file_title(zh, file_kind("gcode", zh).unwrap().0, true), "儲存 CNC 程式");
        assert_eq!(file_title(zh, file_kind("tools", zh).unwrap().0, false), "開啟刀具庫");
        assert!(close_prompt(zh).1.contains("尚未儲存"));
    }

    #[test]
    fn post_import_and_export_filters() {
        for lang in ["en", "pt", "es", "de", "it", "fr", "ru", "tr", "pl", "zh-TW"] {
            assert_eq!(open_file_kind("ofpost", Some(lang)).unwrap().1, &["ofpost", "cps"]);
            assert_eq!(file_kind("ofpost", Some(lang)).unwrap().1, &["ofpost"]);
            assert_eq!(file_kind("cps", Some(lang)).unwrap().1, &["cps"]);
            assert_eq!(open_file_kind("model", Some(lang)), file_kind("model", Some(lang)));
        }
    }

    #[test]
    fn filenames_and_kinds_are_bounded() {
        assert_eq!(suggested_filename("../../modelo.stl"), "modelo.stl");
        assert_eq!(suggested_filename("C:\\Users\\modelo.stl"), "modelo.stl");
        assert!(file_kind("arbitrary", None).is_err());
        assert_eq!(file_kind("model", None).unwrap().1, &["stl", "step", "stp", "ste", "igs", "iges", "obj", "dxf", "svg", "png", "jpg", "jpeg"]);
        for kind in ["model", "step", "stl", "png", "project", "gcode", "ofpost", "ofmachine", "fixtures", "tools", "presets", "export"] {
            assert!(file_kind(kind, None).is_ok());
        }
        assert_eq!(file_kind("project", None).unwrap().0, "Oficina CAM project");
        assert_eq!(file_kind("project", Some("es")).unwrap().0, "proyecto de Oficina CAM");
        assert_eq!(file_kind("project", Some("pt")).unwrap().0, "projeto do Oficina CAM");
        assert_eq!(file_kind("project", Some("de")).unwrap().0, "Oficina CAM-Projekt");
        assert_eq!(file_kind("project", Some("it")).unwrap().0, "progetto di Oficina CAM");
        assert_eq!(file_kind("project", Some("fr")).unwrap().0, "projet Oficina CAM");
        assert_eq!(file_kind("project", Some("unknown")).unwrap().0, "Oficina CAM project");
        assert_eq!(file_title(Some("de"), "CAD-Modell", false), "CAD-Modell öffnen");
        assert_eq!(file_title(Some("it"), "modello STEP", true), "Salva modello STEP");
        assert_eq!(file_title(Some("fr"), "modèle CAO", false), "Ouvrir modèle CAO");
    }
}
