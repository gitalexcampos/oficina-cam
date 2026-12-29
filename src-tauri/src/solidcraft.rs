//! Read-only CAD bridge. The webview cannot choose a host, command, token or path.
//! SolidCraft's authenticated control channel is local JSON-lines, not HTTP.
use base64::{engine::general_purpose::STANDARD, Engine};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{env, fs, io::{BufRead, BufReader, Read, Write}, net::{IpAddr, Ipv4Addr, SocketAddr, TcpStream}, path::{Path, PathBuf}, sync::{Arc, Mutex}, time::{Duration, Instant}};

const MAX_REPLY: usize = 16 * 1024 * 1024;
const MAX_STEP_BYTES: u64 = 25 * 1024 * 1024;
const MAX_STL_BYTES: u64 = 128 * 1024 * 1024;
const MAX_STL_TRIANGLES: u64 = 500_000;
const MAX_SAFE_INTEGER: u64 = 9_007_199_254_740_991;

#[derive(Default)]
pub struct SolidCraftState { lane: Arc<Mutex<()>> }

#[derive(Clone, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Body { id: String, name: String }

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Document {
    id: String,
    name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    document_key: Option<String>,
    active: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    revision: Option<u64>,
    bodies: Vec<Body>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    connected: bool,
    documents: Vec<Document>,
    active_document_id: String,
    busy: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Export {
    bytes_base64: String,
    format: &'static str,
    name: String,
    document_id: String,
    document_name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    document_key: Option<String>,
    body_id: String,
    body_name: String,
    revision: u64,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Selection {
    document_id: String,
    body_id: String,
    revision: u64,
    document_key: Option<String>,
    #[serde(default)]
    mesh_only: bool,
}

fn failure(kind: &str, text: &str) -> String { format!("{kind}: {text}") }
fn changed() -> String { failure("InvalidStateError", "O documento mudou no SolidCraft. Aguarde a edição terminar e tente novamente.") }
fn malformed() -> String { failure("NotSupportedError", "O SolidCraft retornou dados incompatíveis com a conexão. Atualize o SolidCraft.") }

fn valid_document_key(key: &str) -> bool {
    key.strip_prefix("file-sha256:").is_some_and(|hash| hash.len() == 64 && hash.bytes().all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b)))
}

fn normalized_file_identity(path: &str, windows: bool) -> String {
    if !windows { return path.to_owned(); }
    // canonicalize() uses the extended Windows prefix; an older installation or
    // another entry point can spell the same drive/UNC location without it.
    let path = path.replace('\\', "/");
    let path = if let Some(unc) = path.strip_prefix("//?/UNC/") { format!("//{unc}") }
        else { path.strip_prefix("//?/").unwrap_or(&path).to_owned() };
    // Keep the filesystem's canonical spelling: Windows can enable case-
    // sensitive directories, and folding the entire path could merge two files.
    // Only a drive letter is intrinsically case-insensitive.
    if path.as_bytes().get(1) == Some(&b':') && path.as_bytes()[0].is_ascii_alphabetic() {
        format!("{}{}", path[..1].to_ascii_lowercase(), &path[1..])
    } else { path }
}

fn hash_file_identity(path: &str, windows: bool) -> String {
    let mut hash = Sha256::new();
    hash.update(b"oficina-cam/solidcraft/saved-file/v1\0");
    hash.update(normalized_file_identity(path, windows).as_bytes());
    let encoded: String = hash.finalize().iter().map(|byte| format!("{byte:02x}")).collect();
    format!("file-sha256:{encoded}")
}

fn document_key(path: Option<&str>) -> Option<String> {
    let path = Path::new(path?);
    if !path.is_absolute() || !path.is_file() { return None; }
    let canonical = fs::canonicalize(path).ok()?;
    Some(hash_file_identity(canonical.to_str()?, cfg!(target_os = "windows")))
}

fn text(value: &Value, max: usize) -> Result<String, String> {
    let s = value.as_str().ok_or_else(malformed)?;
    if s.is_empty() || s.len() > max || s.chars().any(char::is_control) { return Err(malformed()); }
    Ok(s.to_owned())
}

fn control_directories() -> Vec<PathBuf> {
    let mut dirs = Vec::new();
    if let Some(path) = env::var_os("SOLIDCRAFT_CONTROL_DIR") { dirs.push(PathBuf::from(path)); }
    #[cfg(target_os = "windows")]
    {
        if let Some(path) = env::var_os("LOCALAPPDATA") { dirs.push(PathBuf::from(path).join("SolidCraft/control")); }
        // A process hosted by an MSIX application can receive redirected AppData.
        // The ordinary per-user desktop SolidCraft still writes in this folder.
        if let Some(path) = env::var_os("USERPROFILE") { dirs.push(PathBuf::from(path).join("AppData/Local/SolidCraft/control")); }
    }
    #[cfg(target_os = "macos")]
    if let Some(path) = env::var_os("HOME") { dirs.push(PathBuf::from(path).join("Library/Application Support/SolidCraft/control")); }
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        if let Some(path) = env::var_os("XDG_DATA_HOME") { dirs.push(PathBuf::from(path).join("solidcraft/control")); }
        else if let Some(path) = env::var_os("HOME") { dirs.push(PathBuf::from(path).join(".local/share/solidcraft/control")); }
    }
    dirs.dedup();
    dirs
}

fn small_file(path: &Path, max: usize) -> Result<String, String> {
    let mut value = String::new();
    fs::File::open(path).map_err(|_| failure("NotFoundError", "Abra o SolidCraft e habilite a conexão local nas preferências de Assistente / MCP."))?
        .take(max as u64 + 1).read_to_string(&mut value).map_err(|_| malformed())?;
    if value.len() > max { return Err(malformed()); }
    Ok(value)
}

fn discover_in(dirs: &[PathBuf]) -> Result<(u16, String), String> {
    for dir in dirs {
        if !dir.join("current.port").is_file() { continue; }
        let port = small_file(&dir.join("current.port"), 16)?.trim().parse::<u16>().map_err(|_| malformed())?;
        if port == 0 { return Err(malformed()); }
        let token = small_file(&dir.join(format!("{port}.token")), 256)?.trim().to_owned();
        if !(32..=128).contains(&token.len()) || !token.bytes().all(|b| b.is_ascii_hexdigit()) { return Err(malformed()); }
        return Ok((port, token));
    }
    Err(failure("NotFoundError", "SolidCraft não encontrado. Abra-o e ative Preferências → Assistente → Agents through MCP → Let AI agents connect."))
}

struct Client {
    reader: BufReader<TcpStream>,
    token: String,
    next_id: u64,
    in_progress: bool,
    subscribed: bool,
}

impl Client {
    fn discover() -> Result<Self, String> {
        let (port, token) = discover_in(&control_directories())?;
        Self::connect(port, token)
    }

    fn connect(port: u16, token: String) -> Result<Self, String> {
        let addr = SocketAddr::new(IpAddr::V4(Ipv4Addr::LOCALHOST), port);
        let stream = TcpStream::connect_timeout(&addr, Duration::from_secs(2))
            .map_err(|_| failure("NotFoundError", "Não foi possível conectar ao SolidCraft. Verifique se ele está aberto e com a conexão local habilitada."))?;
        stream.set_write_timeout(Some(Duration::from_secs(5))).map_err(|_| malformed())?;
        stream.set_read_timeout(Some(Duration::from_secs(8))).map_err(|_| malformed())?;
        Ok(Self { reader: BufReader::new(stream), token, next_id: 0, in_progress: false, subscribed: false })
    }

    fn receive(&mut self, id: u64) -> Result<Value, String> {
        let deadline = Instant::now() + Duration::from_secs(70);
        let mut events = 0usize;
        loop {
            if Instant::now() > deadline || events > 4096 { return Err(failure("TimeoutError", "O SolidCraft não concluiu a resposta. Tente novamente após terminar a edição.")); }
            let mut line = Vec::new();
            // take() keeps a broken/malicious endpoint from allocating indefinitely.
            let len = self.reader.by_ref().take(MAX_REPLY as u64 + 1).read_until(b'\n', &mut line)
                .map_err(|_| failure("TimeoutError", "O SolidCraft não respondeu. Aguarde o cálculo da peça terminar e tente novamente."))?;
            if len == 0 { return Err(failure("NotFoundError", "A conexão com o SolidCraft foi encerrada.")); }
            if len > MAX_REPLY || line.last() != Some(&b'\n') { return Err(malformed()); }
            let reply: Value = serde_json::from_slice(&line).map_err(|_| malformed())?;
            if let Some(event) = reply.get("event").and_then(Value::as_str) {
                events += 1;
                if event == "design.changed" { self.in_progress = reply["params"]["in_progress"].as_bool().unwrap_or(false); }
                continue;
            }
            // A saturated control server refuses before reading the request, so there is no id.
            if reply["ok"] == false && reply["error"] == "too many connections" && reply.get("id").is_none() {
                return Err(failure("BusyError", "SolidCraft · too many connections"));
            }
            if reply["ok"] == false && reply["error"].as_str().is_some_and(|e| e.starts_with("unauthorized")) {
                return Err(failure("NotAllowedError", "O SolidCraft recusou a autenticação local. Reinicie a conexão depois de reabrir o SolidCraft."));
            }
            if reply["id"].as_u64() != Some(id) { return Err(malformed()); }
            return Ok(reply);
        }
    }

    fn exchange(&mut self, method: &str, params: Value) -> Result<Value, String> {
        self.next_id += 1;
        let id = self.next_id;
        let mut request = json!({"id":id,"method":method,"params":params});
        if id == 1 { request["token"] = Value::String(self.token.clone()); }
        let mut bytes = serde_json::to_vec(&request).map_err(|_| malformed())?;
        bytes.push(b'\n');
        self.reader.get_mut().write_all(&bytes).map_err(|_| failure("NotFoundError", "A conexão com o SolidCraft foi encerrada."))?;
        self.receive(id)
    }

    fn reply_result(&self, reply: Value) -> Result<Value, String> {
        if reply["ok"] == true { return Ok(reply["result"].clone()); }
        let message = reply["error"].as_str().unwrap_or("Resposta inválida.");
        // Do not reflect authentication material even if an endpoint echoes it.
        let safe = message.replace(&self.token, "[credencial omitida]").chars().take(500).collect::<String>();
        Err(failure(if reply["busy"] == true { "BusyError" } else { "NotSupportedError" }, &safe))
    }

    fn request(&mut self, method: &str, params: Value) -> Result<Value, String> {
        let reply = self.exchange(method, params)?;
        self.reply_result(reply)
    }

    fn revision(&mut self) -> Result<(String, u64), String> {
        let result = self.request("document.revision", json!({}))?;
        let revision = result["revision"].as_u64().filter(|v| *v <= MAX_SAFE_INTEGER).ok_or_else(malformed)?;
        Ok((text(&result["document_id"], 160)?, revision))
    }

    fn snapshot(&mut self) -> Result<Status, String> {
        if !self.subscribed {
            self.request("control.subscribe", json!({}))?;
            self.subscribed = true;
        }
        let before = self.revision()?;
        let listed = self.request("engine.execute", json!({"command":"document.list","params":{}}))?;
        let inspected = self.request("document.inspect", json!({"bodies":true,"measure":false,"timeline":false}))?;
        let after = self.revision()?;
        if before != after || listed["active_document_id"].as_str() != Some(before.0.as_str()) { return Err(changed()); }
        let rows = listed["documents"].as_array().filter(|rows| rows.len() <= 256).ok_or_else(malformed)?;
        let bodies = parse_bodies(&inspected["bodies"])?;
        let mut documents = Vec::new();
        for row in rows {
            let id = text(&row["document_id"], 160)?;
            let active = id == before.0;
            documents.push(Document { id, name: text(&row["name"], 255)?, document_key: document_key(row["path"].as_str()), active, revision: active.then_some(before.1), bodies: if active { bodies.clone() } else { Vec::new() } });
        }
        if !documents.iter().any(|doc| doc.active) { return Err(changed()); }
        Ok(Status { connected: true, documents, active_document_id: before.0, busy: self.in_progress || !inspected["active_sketch"].is_null() })
    }

    fn export_command(&mut self, path: &Path, body: &str, step: bool) -> Result<(), String> {
        self.reader.get_ref().set_read_timeout(Some(Duration::from_secs(65))).map_err(|_| malformed())?;
        let request = if step {
            json!({"command":"file.export_step","params":{"path":path,"bodies":[body]},"param_check":"strict"})
        } else {
            json!({"command":"file.export_stl","params":{"path":path,"ascii":false,"bodies":[body],"chord":0.01,"lay_on_print_faces":false},"param_check":"strict"})
        };
        self.finish_export(request)
    }

    fn finish_export(&mut self, request: Value) -> Result<(), String> {
        let mut reply = self.exchange("engine.execute", request)?;
        let deadline = Instant::now() + Duration::from_secs(180);
        while reply["running"] == true {
            if Instant::now() >= deadline {
                let _ = self.exchange("control.cancel", json!({}));
                return Err(failure("TimeoutError", "A exportação do SolidCraft demorou demais. O modelo do CAM foi mantido."));
            }
            std::thread::sleep(Duration::from_millis(250));
            let pending = self.request("control.pending", json!({}))?;
            if pending["done"] == true { reply = pending["reply"].clone(); }
            else if pending["pending"].is_null() { return Err(malformed()); }
        }
        self.reply_result(reply)?;
        Ok(())
    }
}

fn parse_bodies(value: &Value) -> Result<Vec<Body>, String> {
    let rows = value.as_array().filter(|rows| rows.len() <= 4096).ok_or_else(malformed)?;
    let mut bodies = Vec::<Body>::new();
    for row in rows {
        let name = text(&row["name"], 255)?;
        let feature = row["feature"].as_u64().filter(|v| *v <= MAX_SAFE_INTEGER).ok_or_else(malformed)?;
        // A name alone would silently retarget a deleted/recreated body. The
        // creating feature stays stable through later operations on the body.
        let id = format!("feature:{feature}:{name}");
        if bodies.iter().any(|body| body.name == name || body.id == id) { return Err(malformed()); }
        bodies.push(Body { id, name });
    }
    Ok(bodies)
}

fn selected<'a>(status: &'a Status, document_id: &str, body_id: &str, revision: u64, expected_key: Option<&str>) -> Result<(&'a Document, &'a Body), String> {
    if status.busy { return Err(failure("BusyError", "Conclua a edição ativa no SolidCraft antes de atualizar o modelo.")); }
    let document = status.documents.iter().find(|doc| doc.id == document_id)
        .ok_or_else(|| failure("NotFoundError", "O documento vinculado não está aberto. Selecione o documento e o corpo novamente."))?;
    if !document.active { return Err(failure("InvalidStateError", "Ative a aba do documento vinculado no SolidCraft para atualizar o modelo.")); }
    if let Some(key) = expected_key {
        if !valid_document_key(key) || document.document_key.as_deref() != Some(key) {
            return Err(failure("InvalidStateError", "O arquivo do SolidCraft não corresponde ao vínculo salvo. Selecione o documento novamente."));
        }
    }
    if document.revision != Some(revision) { return Err(changed()); }
    let body = document.bodies.iter().find(|body| body.id == body_id)
        .ok_or_else(|| failure("NotFoundError", "O corpo vinculado foi removido ou renomeado. Selecione o corpo novamente."))?;
    Ok((document, body))
}

fn read_model_export(path: &Path, format: &str) -> Result<Vec<u8>, String> {
    let metadata = fs::symlink_metadata(path).map_err(|_| failure("NotFoundError", "O SolidCraft não gerou o arquivo solicitado."))?;
    if !metadata.is_file() || metadata.file_type().is_symlink() {
        return Err(failure("DataError", "O modelo exportado deve ser um arquivo regular."));
    }
    let stl = format == "stl";
    let limit = if stl { MAX_STL_BYTES } else { MAX_STEP_BYTES };
    if metadata.len() > limit {
        let reason = if stl { "O STL excede 128 MiB. Exporte em STL binário ou use STEP." } else { "O modelo exportado excede 25 MB." };
        return Err(failure("DataError", reason));
    }
    let mut file = fs::File::open(path).map_err(|_| malformed())?;
    let mut bytes = Vec::new();
    if stl {
        // The bridge requests a binary STL without padding. Validate it before
        // allocating the payload or sending a large Base64 string to the webview.
        let invalid = || failure("DataError", "O SolidCraft retornou um STL binário incompleto ou vazio.");
        let mut header = [0; 84];
        file.read_exact(&mut header).map_err(|_| invalid())?;
        let count = u32::from_le_bytes(header[80..84].try_into().map_err(|_| invalid())?) as u64;
        if count == 0 || metadata.len() != 84 + 50 * count { return Err(invalid()); }
        if count > MAX_STL_TRIANGLES {
            let reason = format!(
                "Este STL contém {count} triângulos. O limite é {MAX_STL_TRIANGLES}. Exporte com tolerância maior ou use STEP."
            );
            return Err(failure("DataError", &reason));
        }
        bytes.extend_from_slice(&header);
    }
    let remaining = metadata.len() - bytes.len() as u64;
    bytes.reserve_exact(remaining as usize);
    file.take(remaining + 1).read_to_end(&mut bytes).map_err(|_| malformed())?;
    if bytes.len() as u64 != metadata.len() { return Err(malformed()); }
    if format == "step" {
        let valid = std::str::from_utf8(&bytes).is_ok_and(|source| {
            let source = source.trim_start_matches('\u{feff}').trim();
            source.starts_with("ISO-10303-21;") && source.ends_with("END-ISO-10303-21;")
        });
        if !valid { return Err(failure("DataError", "O SolidCraft retornou um STEP inválido.")); }
    }
    Ok(bytes)
}

fn export(client: &mut Client, document_id: &str, body_id: &str, revision: u64, expected_key: Option<&str>, mesh_only: bool) -> Result<Export, String> {
    if document_id.len() > 160 || body_id.len() > 600 || revision > MAX_SAFE_INTEGER { return Err(malformed()); }
    let before = client.snapshot()?;
    let (document, body) = selected(&before, document_id, body_id, revision, expected_key)?;
    let temp = tempfile::Builder::new().prefix("oficina-cam-solidcraft-").tempdir()
        .map_err(|_| failure("NotAllowedError", "Não foi possível criar o arquivo temporário da conexão."))?;
    let step_path = temp.path().join("body.step");
    let step = if mesh_only { None } else {
        match client.export_command(&step_path, &body.name, true) {
            Ok(()) => read_model_export(&step_path, "step").ok(),
            Err(error) if error.starts_with("BusyError:") => return Err(error),
            Err(_) => None,
        }
    };
    let (format, bytes) = if let Some(bytes) = step {
        ("step", bytes)
    } else {
        // Recheck the same file, revision and body before the mesh fallback.
        let current = client.snapshot()?;
        let (current_document, _) = selected(&current, document_id, body_id, revision, expected_key)?;
        if current.active_document_id != before.active_document_id || current_document.document_key != document.document_key { return Err(changed()); }
        let path = temp.path().join("body.stl");
        client.export_command(&path, &body.name, false)?;
        ("stl", read_model_export(&path, "stl")?)
    };
    let after = client.snapshot()?;
    let (after_document, _) = selected(&after, document_id, body_id, revision, expected_key)?;
    // An edit or tab switch during tessellation must never replace the CAM model.
    if after.active_document_id != before.active_document_id || after_document.document_key != document.document_key { return Err(changed()); }
    let clean_name: String = body.name.chars().map(|c| if matches!(c, '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|') { '_' } else { c }).collect();
    Ok(Export { bytes_base64: STANDARD.encode(bytes), format, name: format!("{clean_name}.{format}"), document_id: document.id.clone(), document_name: document.name.clone(), document_key: document.document_key.clone(), body_id: body.id.clone(), body_name: body.name.clone(), revision })
}

// Only the machine editor requests a whole visible assembly. No caller-chosen
// destination, exporter or script is accepted here. Part links remain body-only.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct DrawingSelection {
    document_id: String,
    document_key: Option<String>,
    revision: u64,
    name: String,
}

fn check_drawing(status: &Status, drawing: &DrawingSelection) -> Result<(), String> {
    if status.busy || status.active_document_id != drawing.document_id || drawing.revision > MAX_SAFE_INTEGER {
        return Err(changed());
    }
    let doc = status.documents.iter().find(|d| d.active && d.id == drawing.document_id).ok_or_else(changed)?;
    if doc.name != drawing.name || doc.revision != Some(drawing.revision) || doc.document_key != drawing.document_key {
        return Err(changed());
    }
    Ok(())
}

fn read_assembly(path: &Path) -> Result<Vec<u8>,String> {
    let info = fs::symlink_metadata(path).map_err(|_| malformed())?;
    if !info.file_type().is_file() || !(20..=64*1024*1024).contains(&info.len()) { return Err(malformed()); }
    let mut bytes = Vec::with_capacity(info.len() as usize);
    fs::File::open(path).map_err(|_| malformed())?.take(info.len()+1)
        .read_to_end(&mut bytes).map_err(|_| malformed())?;
    if bytes.len() as u64 != info.len() || !bytes.starts_with(b"glTF\x02\x00\x00\x00")
        || bytes[8..12] != (bytes.len() as u32).to_le_bytes() { return Err(malformed()); }
    Ok(bytes)
}

fn machine_snapshot(client: &mut Client, selection: &DrawingSelection) -> Result<Vec<u8>,String> {
    check_drawing(&client.snapshot()?, selection)?;
    let temp = tempfile::Builder::new().prefix("oficina-cam-assembly-").tempdir().map_err(|_| malformed())?;
    let path = temp.path().join("machine.glb");
    client.reader.get_ref().set_read_timeout(Some(Duration::from_secs(65))).map_err(|_| malformed())?;
    client.finish_export(json!({"command":"file.export","param_check":"strict",
        "params":{"path":path,"chord":0.45,"visible_only":true}}))?;
    check_drawing(&client.snapshot()?, selection)?;
    read_assembly(&path)
}

#[tauri::command]
pub async fn solidcraft_machine_snapshot(selection: DrawingSelection, state: tauri::State<'_, SolidCraftState>)
    -> Result<tauri::ipc::Response,String> {
    let lane = state.lane.clone();
    tauri::async_runtime::spawn_blocking(move || {
        let _guard = lane.try_lock().map_err(|_| failure("BusyError","A conexão com o SolidCraft está ocupada."))?;
        machine_snapshot(&mut Client::discover()?, &selection).map(tauri::ipc::Response::new)
    }).await.map_err(|_| malformed())?
}

#[tauri::command]
pub async fn solidcraft_status(state: tauri::State<'_, SolidCraftState>) -> Result<Status, String> {
    let lane = state.lane.clone();
    tauri::async_runtime::spawn_blocking(move || {
        let _guard = lane.try_lock().map_err(|_| failure("BusyError", "A conexão com o SolidCraft está ocupada."))?;
        Client::discover()?.snapshot()
    }).await.map_err(|_| failure("OperationError", "Falha na conexão com o SolidCraft."))?
}

#[tauri::command]
pub async fn solidcraft_export(selection: Selection, state: tauri::State<'_, SolidCraftState>) -> Result<Export, String> {
    let lane = state.lane.clone();
    tauri::async_runtime::spawn_blocking(move || {
        let _guard = lane.try_lock().map_err(|_| failure("BusyError", "A conexão com o SolidCraft está ocupada."))?;
        export(&mut Client::discover()?, &selection.document_id, &selection.body_id, selection.revision, selection.document_key.as_deref(), selection.mesh_only)
    }).await.map_err(|_| failure("OperationError", "Falha na exportação do SolidCraft."))?
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::net::TcpListener;

    #[test]
    fn model_export_checks_header_and_source_budgets_before_reading_geometry() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("body.stl");
        let mut file = fs::File::create(&path).unwrap();
        let count = 612_000u32;
        file.write_all(&[0; 80]).unwrap();
        file.write_all(&count.to_le_bytes()).unwrap();
        file.set_len(84 + 50 * u64::from(count)).unwrap();
        assert!(read_model_export(&path, "step").unwrap_err().contains("25 MB"));
        let message = read_model_export(&path, "stl").unwrap_err();
        assert!(message.contains("612000") && message.contains(&MAX_STL_TRIANGLES.to_string()) && message.contains("STEP"));
        file.set_len(134).unwrap();
        assert!(read_model_export(&path, "stl").unwrap_err().contains("incompleto"));
        file.set_len(MAX_STL_BYTES + 1).unwrap();
        assert!(read_model_export(&path, "stl").unwrap_err().contains("128 MiB"));
    }

    #[test]
    fn discovery_is_bounded_and_does_not_accept_arbitrary_addresses() {
        let dir = tempfile::tempdir().unwrap();
        let paths = vec![dir.path().to_owned()];
        assert!(discover_in(&paths).is_err());
        fs::write(dir.path().join("current.port"), "27878\n").unwrap();
        fs::write(dir.path().join("27878.token"), "a".repeat(64)).unwrap();
        assert_eq!(discover_in(&paths).unwrap().0, 27878);
        for invalid in ["0", "65536", "example.com:80", "../../token"] {
            fs::write(dir.path().join("current.port"), invalid).unwrap();
            assert!(discover_in(&paths).is_err());
        }
    }

    #[test]
    fn body_identity_includes_creator_and_does_not_follow_reused_names() {
        let a = parse_bodies(&json!([{"name":"Plate","feature":2}])).unwrap();
        let b = parse_bodies(&json!([{"name":"Plate","feature":20}])).unwrap();
        assert_ne!(a[0].id, b[0].id);
        assert!(parse_bodies(&json!([{"name":"Plate"}])).is_err());
        assert!(parse_bodies(&json!([{"name":"Plate","feature":2},{"name":"Plate","feature":3}])).is_err());
    }

    #[test]
    fn selection_requires_same_active_document_revision_and_body() {
        let mut status = Status { connected: true, active_document_id: "doc".into(), busy: false, documents: vec![Document { id:"doc".into(),name:"Part".into(),document_key:None,active:true,revision:Some(4),bodies:vec![Body{id:"feature:1:Body".into(),name:"Body".into()}] }] };
        assert!(selected(&status,"doc","feature:1:Body",4,None).is_ok());
        assert!(selected(&status,"doc","feature:1:Body",3,None).is_err());
        assert!(selected(&status,"other","feature:1:Body",4,None).is_err());
        assert!(selected(&status,"doc","feature:2:Body",4,None).is_err());
        status.documents[0].active=false;
        assert!(selected(&status,"doc","feature:1:Body",4,None).is_err());
        status.documents[0].active=true;status.busy=true;
        assert!(selected(&status,"doc","feature:1:Body",4,None).is_err());
    }

    fn server(replies: Vec<Value>) -> (u16, std::thread::JoinHandle<Vec<Value>>) {
        let listener=TcpListener::bind((Ipv4Addr::LOCALHOST,0)).unwrap();
        let port=listener.local_addr().unwrap().port();
        let task=std::thread::spawn(move || {
            let (stream,_)=listener.accept().unwrap();
            let mut reader=BufReader::new(stream);let mut requests=Vec::new();
            for mut reply in replies {
                let mut line=String::new();reader.read_line(&mut line).unwrap();
                let request:Value=serde_json::from_str(&line).unwrap();
                reply["id"]=request["id"].clone();requests.push(request);
                writeln!(reader.get_mut(),"{}",reply).unwrap();
            }
            requests
        });
        (port,task)
    }

    #[test]
    fn protocol_authenticates_first_request_only_and_rejects_racing_revision() {
        let revision=|n| json!({"ok":true,"result":{"document_id":"doc","revision":n}});
        let (port,task)=server(vec![revision(4),revision(4),json!({"ok":true,"result":{"active_document_id":"doc","documents":[{"document_id":"doc","name":"Part"}]}}),json!({"ok":true,"result":{"bodies":[{"name":"Body","feature":1}],"active_sketch":null}}),revision(5)]);
        let token="c".repeat(64);let mut client=Client::connect(port,token.clone()).unwrap();
        assert!(client.snapshot().unwrap_err().starts_with("InvalidStateError:"));
        let requests=task.join().unwrap();
        assert_eq!(requests[0]["token"],token);
        assert!(requests.iter().skip(1).all(|request|request.get("token").is_none()));
    }

    #[test]
    fn assembly_snapshot_is_explicit_bounded_and_bound_to_the_tab() {
        let document = Document { id:"a".into(), name:"router".into(), document_key:None, active:true,
            revision:Some(6), bodies:vec![] };
        let mut other = document.clone();
        other.active = false;
        other.id = "b".into();
        let mut status = Status { connected:true, documents:vec![document,other],
            active_document_id:"a".into(), busy:false };
        let request = DrawingSelection { document_id:"a".into(), name:"router".into(), document_key:None, revision:6 };
        check_drawing(&status,&request).unwrap();
        status.documents[0].revision = Some(7);
        assert!(check_drawing(&status,&request).is_err());
        status.documents[0].revision = Some(6);
        status.active_document_id = "b".into();
        assert!(check_drawing(&status,&request).is_err());
        let dir = tempfile::tempdir().unwrap();
        let file = dir.path().join("machine.glb");
        let mut bytes = vec![0;20];
        bytes[..8].copy_from_slice(b"glTF\x02\x00\x00\x00");
        fs::write(&file,&bytes).unwrap();
        assert!(read_assembly(&file).is_err());
        bytes[8..12].copy_from_slice(&20_u32.to_le_bytes());
        fs::write(&file,&bytes).unwrap();
        assert_eq!(read_assembly(&file).unwrap(),bytes);
        assert!(read_assembly(dir.path()).is_err());
    }

    #[test]
    fn authentication_error_never_reflects_secret() {
        let token="d".repeat(64);
        let (port,task)=server(vec![json!({"ok":false,"error":format!("unauthorized: {token}")})]);
        let mut client=Client::connect(port,token.clone()).unwrap();
        let error=client.revision().unwrap_err();assert!(!error.contains(&token));
        assert!(error.starts_with("NotAllowedError:"));task.join().unwrap();
    }

    #[test]
    fn exports_step_with_stl_fallback_and_discards_changed_models() {
        for race in 0..6 {
            let designs=tempfile::tempdir().unwrap();
            let first_design=designs.path().join("first.sc");let second_design=designs.path().join("second.sc");
            fs::write(&first_design,b"first").unwrap();fs::write(&second_design,b"second").unwrap();
            let listener=TcpListener::bind((Ipv4Addr::LOCALHOST,0)).unwrap();
            let port=listener.local_addr().unwrap().port();
            let task=std::thread::spawn(move || {
                let (stream,_)=listener.accept().unwrap();let mut reader=BufReader::new(stream);
                let mut exported_path=None;let mut did_export=false;
                loop {
                    let mut line=String::new();if reader.read_line(&mut line).unwrap()==0 { break; }
                    let request:Value=serde_json::from_str(&line).unwrap();
                    let method=request["method"].as_str().unwrap();
                    let result=match method {
                        "control.subscribe"|"document.revision"=>json!({"document_id":"doc","revision":if race==1&&did_export {5}else{4}}),
                        "document.inspect"=>json!({"active_sketch":null,"bodies":[{"name":"Other","feature":7},{"name":"Body","feature":1}]}),
                        "engine.execute" if request["params"]["command"]=="document.list"=>json!({"active_document_id":"doc","documents":[{"document_id":"doc","name":"Part","path":if race==2&&did_export {&second_design}else{&first_design}}]}),
                        "engine.execute" if request["params"]["command"]=="file.export_step"=>{
                            assert_ne!(race,5,"explicit STL fallback skips STEP");
                            let params=&request["params"]["params"];
                            assert_eq!(params["bodies"],json!(["Body"]));
                            if race!=3&&race!=4 {
                                writeln!(reader.get_mut(),"{}",json!({"id":request["id"],"ok":false,"error":"Unknown command"})).unwrap();
                                continue;
                            }
                            let path=PathBuf::from(params["path"].as_str().unwrap());
                            assert_eq!(path.file_name().unwrap(),"body.step");
                            let bytes: &[u8] = if race==4 { b"broken STEP" } else { b"ISO-10303-21;\nEND-ISO-10303-21;\n" };
                            fs::write(&path,bytes).unwrap();
                            exported_path=Some(path);did_export=true;
                            json!({})
                        },
                        "engine.execute" if request["params"]["command"]=="file.export_stl"=>{
                            let params=&request["params"]["params"];
                            assert_eq!(params["bodies"],json!(["Body"]));
                            assert_eq!(params["lay_on_print_faces"],false);
                            assert_eq!(params["ascii"],false);
                            assert_eq!(params["chord"],0.01);
                            let path=PathBuf::from(params["path"].as_str().unwrap());
                            assert_eq!(path.file_name().unwrap(),"body.stl");
                            assert!(path.parent().unwrap().file_name().unwrap().to_string_lossy().starts_with("oficina-cam-solidcraft-"));
                            let mut bytes=vec![0u8;134];bytes[80..84].copy_from_slice(&1u32.to_le_bytes());
                            fs::write(&path,bytes).unwrap();exported_path=Some(path);did_export=true;
                            json!({"bytes":134})
                        },
                        _=>panic!("unexpected method {method}"),
                    };
                    writeln!(reader.get_mut(),"{}",json!({"id":request["id"],"ok":true,"result":result})).unwrap();
                }
                exported_path.unwrap()
            });
            let mut client=Client::connect(port,"e".repeat(64)).unwrap();
            let result=export(&mut client,"doc","feature:1:Body",4,None,race==5);drop(client);
            if race==1||race==2 { assert!(result.unwrap_err().starts_with("InvalidStateError:")); }
            else { let value=result.unwrap();assert_eq!(value.body_id,"feature:1:Body");assert_eq!(value.format,if race==3 {"step"}else{"stl"});if race!=3 {assert_eq!(STANDARD.decode(value.bytes_base64).unwrap().len(),134);} }
            let path=task.join().unwrap();assert!(!path.exists(),"temporary export must be removed after success and rejection");
        }
    }

    #[test]
    fn saved_file_key_survives_restart_without_matching_a_same_named_file() {
        let temp=tempfile::tempdir().unwrap();
        let first=temp.path().join("first");let second=temp.path().join("second");
        fs::create_dir(&first).unwrap();fs::create_dir(&second).unwrap();
        let first=first.join("Part.sc");let second=second.join("Part.sc");
        fs::write(&first,b"design A").unwrap();fs::write(&second,b"design B").unwrap();
        let key=document_key(first.to_str()).unwrap();
        assert!(valid_document_key(&key));assert!(!key.contains("Part.sc"));
        assert_ne!(Some(key.clone()),document_key(second.to_str()));
        let alias=first.parent().unwrap().join(".").join("Part.sc");
        assert_eq!(Some(key.clone()),document_key(alias.to_str()));
        // Saving changed model bytes does not change the identity of this file.
        fs::write(&first,b"updated design A").unwrap();
        assert_eq!(Some(key.clone()),document_key(first.to_str()));
        let mut status=Status {connected:true,active_document_id:"old-session".into(),busy:false,documents:vec![Document{id:"old-session".into(),name:"Part".into(),document_key:Some(key.clone()),active:true,revision:Some(4),bodies:vec![Body{id:"feature:2:Body".into(),name:"Body".into()}]}]};
        assert!(selected(&status,"old-session","feature:2:Body",4,Some(&key)).is_ok());
        status.active_document_id="new-session".into();status.documents[0].id="new-session".into();
        assert!(selected(&status,"old-session","feature:2:Body",4,Some(&key)).is_err());
        assert!(selected(&status,"new-session","feature:2:Body",4,Some(&key)).is_ok());
        status.documents[0].document_key=document_key(second.to_str());
        assert!(selected(&status,"new-session","feature:2:Body",4,Some(&key)).is_err());
        assert!(document_key(None).is_none());assert!(document_key(Some("Part.sc")).is_none());
        assert!(document_key(temp.path().join("missing.sc").to_str()).is_none());
    }

    #[test]
    fn file_key_normalizes_windows_prefix_but_preserves_case_sensitive_names() {
        assert_eq!(hash_file_identity(r"C:\Parts\Part.sc",true),hash_file_identity(r"\\?\c:\Parts\Part.sc",true));
        assert_eq!(hash_file_identity(r"\\server\share\Part.sc",true),hash_file_identity(r"\\?\UNC\server\share\Part.sc",true));
        assert_ne!(hash_file_identity(r"C:\Parts\Part.sc",true),hash_file_identity(r"C:\Parts\part.sc",true));
        assert_ne!(hash_file_identity("/parts/Part.sc",false),hash_file_identity("/parts/part.sc",false));
        for key in ["Part", "file-sha256:../Part.sc", "file-sha256:ABCDEF"] { assert!(!valid_document_key(key)); }
    }
}
