//! Local MCP transport. It only brokers the fixed CAM catalog into the main
//! webview; it cannot execute code, grant files, or control a CNC machine.
use crate::storage::{atomic_write, error, io_error};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{collections::{HashMap, VecDeque}, fs, io::{Read, Write}, net::{Ipv4Addr, SocketAddr, TcpListener, TcpStream}, path::{Path, PathBuf}, sync::{atomic::{AtomicBool, AtomicU64, AtomicUsize, Ordering}, mpsc, Arc, Mutex}, thread::{self, JoinHandle}, time::{Duration, Instant, SystemTime, UNIX_EPOCH}};
use tauri::{Emitter, State};

const DEFAULT_PORT: u16 = 49731;
const MAX_HEADER: usize = 16 * 1024;
const MAX_BODY: usize = 36 * 1024 * 1024;
const MAX_RESULT: usize = 4 * 1024 * 1024;
const MAX_CONNECTIONS: usize = 8;
const CALL_TIMEOUT: Duration = Duration::from_secs(15);
const PROTOCOL: &str = "2025-11-25";
const PROTOCOLS: &[&str] = &["2025-03-26", "2025-06-18", PROTOCOL];
type Dispatch = Arc<dyn Fn(ToolRequest) -> Result<(), String> + Send + Sync>;

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Configuration { enabled: bool, port: u16, allow_changes: bool }
impl Default for Configuration {
    fn default() -> Self { Self { enabled: false, port: DEFAULT_PORT, allow_changes: false } }
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ToolRequest {
    request_id: String,
    owner: Option<u64>,
    session_expires_at: Option<u64>,
    generation: u64,
    name: String,
    arguments: Value,
    allow_changes: bool,
    expires_at: u64,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct Activity { tool: String, at: u64, state: String }

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    enabled: bool,
    running: bool,
    port: u16,
    allow_changes: bool,
    url: String,
    token: String,
    error: Option<String>,
    last_request: Option<Activity>,
}

struct Pending { sender: mpsc::Sender<Value>, generation: u64, claimed: bool, deadline: Instant }
// Session secrets remain at the HTTP boundary. Only a non-secret owner and
// a fixed deadline cross the native event bridge.
#[derive(Clone, Copy)]
struct Client { owner: u64, expires_at: u64 }
struct Core {
    clients: Mutex<HashMap<String, Client>>,
    configuration: Mutex<Configuration>,
    token: Mutex<String>,
    diagnostics: Mutex<(Option<String>, Option<Activity>)>,
    pending: Mutex<HashMap<String, Pending>>,
    project_artifacts: Mutex<VecDeque<(Option<u64>, String)>>,
    generation: AtomicU64,
    sequence: AtomicU64,
    running: AtomicBool,
    connections: AtomicUsize,
}

pub struct McpState {
    root: PathBuf,
    core: Arc<Core>,
    listener: Mutex<Option<JoinHandle<()>>>,
    configure_lane: Mutex<()>,
}

fn now() -> u64 { SystemTime::now().duration_since(UNIX_EPOCH).map(|n| n.as_millis().min(u64::MAX as u128) as u64).unwrap_or(0) }
fn tool_error(message: &str) -> Value { json!({"content":[{"type":"text","text":message}],"isError":true}) }
fn artifact_error(code: &str, message: &str) -> Value {
    let data = json!({"error":{"code":code,"message":message}});
    json!({"content":[{"type":"text","text":data.to_string()}],"structuredContent":data,"isError":true})
}
fn nc_denied() -> Value {
    artifact_error("NC_ACCESS_DENIED", "NC output is local only. Review and export the program in Oficina CAM.")
}
fn fresh_token() -> Result<String, String> {
    let mut bytes = [0u8; 32];
    getrandom::fill(&mut bytes).map_err(|_| error("OperationError", "Não foi possível gerar a chave MCP."))?;
    Ok(bytes.iter().map(|byte| format!("{byte:02x}")).collect())
}
fn token_valid(value: &str) -> bool { value.len() == 64 && value.bytes().all(|b| b.is_ascii_hexdigit()) }
fn private_write(path: &Path, value: &[u8]) -> Result<(), String> {
    // Set permissions on the temporary inode before it ever contains the key.
    let parent = path.parent().ok_or_else(|| error("NotFoundError", "Pasta MCP indisponível."))?;
    let mut file = tempfile::NamedTempFile::new_in(parent).map_err(io_error)?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        file.as_file().set_permissions(fs::Permissions::from_mode(0o600)).map_err(io_error)?;
    }
    file.write_all(value).map_err(io_error)?;
    file.as_file().sync_all().map_err(io_error)?;
    file.persist(path).map_err(|e| io_error(e.error))?;
    Ok(())
}
fn load_token(root: &Path) -> Result<String, String> {
    let path = root.join("mcp-token");
    let read = || -> std::io::Result<String> {
        let mut value = String::new();
        fs::File::open(&path)?.take(257).read_to_string(&mut value)?;
        Ok(value)
    };
    match read() {
        Ok(token) if token_valid(&token) => Ok(token),
        Ok(_) => Err(error("DataError", "Chave MCP inválida. Gere uma nova chave nas configurações.")),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => { let token = fresh_token()?; private_write(&path, token.as_bytes())?; Ok(token) }
        Err(e) => Err(io_error(e)),
    }
}
fn catalog() -> Vec<Value> {
    serde_json::from_str::<Value>(include_str!("../../src/desktop/mcp-tools.json"))
        .expect("MCP catalog must be valid JSON")["tools"].as_array()
        .expect("MCP catalog must contain tools").clone()
}

impl Core {
    fn status(&self) -> Status {
        let config = self.configuration.lock().unwrap().clone();
        let diagnostics = self.diagnostics.lock().unwrap().clone();
        Status { enabled: config.enabled, running: self.running.load(Ordering::SeqCst), port: config.port,
            allow_changes: config.allow_changes, url: format!("http://127.0.0.1:{}/mcp", config.port),
            token: self.token.lock().unwrap().clone(), error: diagnostics.0, last_request: diagnostics.1 }
    }
    fn stop(&self) {
        self.running.store(false, Ordering::SeqCst);
        self.generation.fetch_add(1, Ordering::SeqCst);
        self.clients.lock().unwrap().clear();
        self.project_artifacts.lock().unwrap().clear();
        let pending = std::mem::take(&mut *self.pending.lock().unwrap());
        for (_, value) in pending { let _ = value.sender.send(tool_error("MCP stopped or reconfigured. Inspect the project before retrying.")); }
    }
    fn activity(&self, tool: &str, state: &str) {
        self.diagnostics.lock().unwrap().1 = Some(Activity { tool: tool.to_owned(), at: now(), state: state.to_owned() });
    }
    fn claim(&self, request_id: &str) -> bool {
        let mut pending = self.pending.lock().unwrap();
        let Some(request) = pending.get_mut(request_id) else { return false; };
        if request.claimed || request.deadline <= Instant::now() || !self.running.load(Ordering::SeqCst)
            || request.generation != self.generation.load(Ordering::SeqCst) { return false; }
        request.claimed = true;
        true
    }
    fn complete(&self, request_id: &str, result: Value) -> Result<bool, String> {
        if !result.is_object() || !result.get("content").is_some_and(Value::is_array) {
            return Err(error("DataError", "Resposta MCP inválida."));
        }
        let result = if serde_json::to_vec(&result).map_err(|e| error("DataError", e))?.len() > MAX_RESULT {
            tool_error("MCP result exceeds 4 MiB. Read the artifact in smaller chunks.")
        } else { result };
        let mut pending = self.pending.lock().unwrap();
        let Some(request) = pending.get(request_id) else { return Ok(false); };
        if !request.claimed || request.deadline <= Instant::now() || request.generation != self.generation.load(Ordering::SeqCst) { return Ok(false); }
        let request = pending.remove(request_id).unwrap();
        Ok(request.sender.send(result).is_ok())
    }
    // Only a successful project export can issue a readable ID. Older bridges
    // do not label artifacts and therefore cannot authorize an NC download.
    fn project_result(&self, generation: u64, owner: Option<u64>, requested: Option<&str>, result: Value) -> Value {
        let data = &result["structuredContent"];
        if result["isError"] == true {
            // Never forward free-form renderer errors or their original content.
            return match data["error"]["code"].as_str() {
                Some("ARTIFACT_NOT_FOUND") => artifact_error("ARTIFACT_NOT_FOUND", "Artifact unavailable. Export the project again."),
                Some("INVALID_OFFSET") => artifact_error("INVALID_OFFSET", "Use the nextOffset from the previous read."),
                Some("INVALID_ARGUMENT") => artifact_error("INVALID_ARGUMENT", "Check the project or artifact arguments."),
                Some("APP_BUSY") => artifact_error("APP_BUSY", "Wait for the application to finish."),
                Some("PROJECT_ACCESS_DENIED") => artifact_error("PROJECT_ACCESS_DENIED", "Approve this project copy locally in Oficina CAM."),
                Some("SETUP_NOT_FOUND") => artifact_error("SETUP_NOT_FOUND", "Unknown setup. Refresh the project."),
                Some("REVISION_CONFLICT") => artifact_error("REVISION_CONFLICT", "Project changed. Refresh the project."),
                Some("PROJECT_NOT_FOUND") => artifact_error("PROJECT_NOT_FOUND", "Unknown project. Call list_projects."),
                Some("EXPORT_TOO_LARGE") => artifact_error("EXPORT_TOO_LARGE", "Use the application export dialog."),
                Some("REQUEST_EXPIRED") => artifact_error("REQUEST_EXPIRED", "Refresh the MCP connection."),
                _ => nc_denied(),
            };
        }
        let Some(id) = data["artifactId"].as_str() else { return nc_denied(); };
        if id.is_empty() || id.len() > 100 || data["kind"] != "ofcam" || data["mimeType"] != "application/json"
            || !data["name"].as_str().is_some_and(|name| name.ends_with(".ofcam")) {
            return nc_denied();
        }
        let mut safe = json!({"artifactId":id,"kind":"ofcam","mimeType":"application/json","name":data["name"]});
        if !data["projectId"].is_string() { return nc_denied(); }
        safe["projectId"] = data["projectId"].clone();
        for key in ["revision", "byteLength", "nextOffset"] {
            if !data[key].is_u64() { return nc_denied(); }
            safe[key] = data[key].clone();
        }
        let mut ids = self.project_artifacts.lock().unwrap();
        if generation != self.generation.load(Ordering::SeqCst) || !self.running.load(Ordering::SeqCst) {
            return tool_error("MCP is stopped or reconfigured.");
        }
        if let Some(expected) = requested {
            if id != expected || !ids.iter().any(|(issued, known)| *issued == owner && known == id) || !data["text"].is_string()
                || !data["offset"].is_u64() || !data["eof"].is_boolean() { return nc_denied(); }
            for key in ["text", "offset", "eof"] { safe[key] = data[key].clone(); }
        } else {
            if data.get("text").is_some() || !data["createdAt"].is_u64() || !data["expiresAt"].is_u64() { return nc_denied(); }
            for key in ["createdAt", "expiresAt"] { safe[key] = data[key].clone(); }
            if ids.len() == 4 { ids.pop_front(); }
            ids.push_back((owner, id.to_owned()));
        }
        // Both MCP representations must describe the same checked response.
        json!({"content":[{"type":"text","text":safe.to_string()}],"structuredContent":safe})
    }
    fn call(&self, generation: u64, client: Option<Client>, dispatch: &Dispatch, name: &str, arguments: Value, timeout: Duration) -> Value {
        let tools = catalog();
        let Some(tool) = tools.iter().find(|tool| tool["name"].as_str() == Some(name)) else { return tool_error("Unknown CAM tool."); };
        if !arguments.is_object() { return tool_error("Tool arguments must be an object."); }
        // readOnlyHint describes project mutation only. It never grants NC access.
        if name == "export_gcode" {
            self.activity(name, "denied");
            return nc_denied();
        }
        let owner = client.map(|c| c.owner);
        let requested = if name == "read_artifact" {
            let id = arguments["artifactId"].as_str().unwrap_or_default();
            if !self.project_artifacts.lock().unwrap().iter().any(|(issued, known)| *issued == owner && known == id) {
                self.activity(name, "denied");
                return artifact_error("ARTIFACT_NOT_FOUND", "Artifact expired, was evicted or belongs to another application session. Export again.");
            }
            Some(id.to_owned())
        } else { None };
        let config = self.configuration.lock().unwrap().clone();
        if !config.allow_changes && tool["annotations"]["readOnlyHint"] != Value::Bool(true) {
            self.activity(name, "denied");
            return tool_error("MCP is read-only. Enable project changes in Oficina CAM settings to use this tool.");
        }
        let (sender, receiver) = mpsc::channel();
        let request_id = format!("{generation}-{}", self.sequence.fetch_add(1, Ordering::SeqCst));
        let expires_at = now().saturating_add(timeout.as_millis().min(u64::MAX as u128) as u64)
            .min(client.map_or(u64::MAX, |c| c.expires_at));
        let deadline = Instant::now() + timeout;
        {
            let mut pending = self.pending.lock().unwrap();
            if !self.running.load(Ordering::SeqCst) || self.generation.load(Ordering::SeqCst) != generation { return tool_error("MCP is stopped or reconfigured."); }
            if pending.len() >= MAX_CONNECTIONS { return tool_error("MCP request queue is full. Try again after the current requests finish."); }
            pending.insert(request_id.clone(), Pending { sender, generation, claimed: false, deadline });
        }
        self.activity(name, "running");
        if dispatch(ToolRequest { request_id: request_id.clone(), generation,
            owner: client.map(|c| c.owner), session_expires_at: client.map(|c| c.expires_at), name: name.to_owned(), arguments, allow_changes: config.allow_changes, expires_at }).is_err() {
            self.pending.lock().unwrap().remove(&request_id); self.activity(name, "error");
            return tool_error("The desktop interface is not ready. Keep Oficina CAM open and try again.");
        }
        let result = match receiver.recv_timeout(timeout) {
            Ok(result) => result,
            Err(_) => { self.pending.lock().unwrap().remove(&request_id); tool_error("The desktop did not reply in time. Inspect the project before retrying; a claimed command may already have started.") }
        };
        let result = if name == "export_project" || name == "read_artifact" {
            self.project_result(generation, owner, requested.as_deref(), result)
        } else { result };
        self.activity(name, if result["isError"] == Value::Bool(true) { "error" } else { "done" });
        result
    }
}

impl McpState {
    pub fn new(root: PathBuf) -> Self {
        let mut startup_error = None;
        let config = match fs::read(root.join("mcp-settings.json")) {
            Ok(bytes) => match serde_json::from_slice::<Configuration>(&bytes) {
                Ok(value) if value.port >= 1024 => value,
                _ => { startup_error = Some("Configuração MCP inválida; o servidor permanece desativado.".to_owned()); Configuration::default() }
            },
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Configuration::default(),
            Err(_) => { startup_error = Some("Não foi possível ler a configuração MCP.".to_owned()); Configuration::default() }
        };
        let token = load_token(&root).unwrap_or_else(|message| { startup_error = Some(message); String::new() });
        // Even a remembered enabled server waits for the UI to register the
        // broker, then explicitly reapplies its saved configuration.
        Self { root, core: Arc::new(Core { clients: Mutex::new(HashMap::new()), configuration: Mutex::new(config), token: Mutex::new(token),
            diagnostics: Mutex::new((startup_error, None)), pending: Mutex::new(HashMap::new()), project_artifacts: Mutex::new(VecDeque::new()),
            generation: AtomicU64::new(1), sequence: AtomicU64::new(1), running: AtomicBool::new(false), connections: AtomicUsize::new(0) }),
            listener: Mutex::new(None), configure_lane: Mutex::new(()) }
    }
    fn stop_listener(&self) {
        self.core.stop();
        if let Some(handle) = self.listener.lock().unwrap().take() { let _ = handle.join(); }
    }
    fn start(&self, dispatch: Dispatch) -> Result<(), String> {
        let config = self.core.configuration.lock().unwrap().clone();
        if !config.enabled { return Ok(()); }
        if !token_valid(&self.core.token.lock().unwrap()) { return Err(error("DataError", "Gere uma nova chave MCP antes de ativar.")); }
        let listener = TcpListener::bind(SocketAddr::from((Ipv4Addr::LOCALHOST, config.port)))
            .map_err(|_| error("OperationError", "Não foi possível abrir a porta MCP. Ela pode estar em uso; escolha outra porta."))?;
        listener.set_nonblocking(true).map_err(io_error)?;
        let core = self.core.clone();
        let generation = core.generation.load(Ordering::SeqCst);
        core.running.store(true, Ordering::SeqCst);
        let handle = thread::Builder::new().name("oficina-mcp".into()).spawn(move || {
            while core.running.load(Ordering::SeqCst) && core.generation.load(Ordering::SeqCst) == generation {
                match listener.accept() {
                    Ok((mut stream, peer)) => {
                        if !peer.ip().is_loopback() { continue; }
                        // Winsock accept inherits the nonblocking listener mode.
                        // Request workers intentionally use blocking I/O with
                        // deadlines; otherwise partial uploads fail immediately
                        // with WouldBlock instead of waiting for the next bytes.
                        if stream.set_nonblocking(false).is_err() { continue; }
                        if core.connections.fetch_add(1, Ordering::SeqCst) >= MAX_CONNECTIONS {
                            core.connections.fetch_sub(1, Ordering::SeqCst);
                            if stream.set_write_timeout(Some(Duration::from_secs(1))).is_err() { continue; }
                            let _ = send_response(&mut stream, Response::message(503, "Too many local MCP connections.")); continue;
                        }
                        let child = core.clone(); let next_dispatch = dispatch.clone();
                        let spawn = thread::Builder::new().name("oficina-mcp-request".into()).spawn(move || {
                            let _guard = ConnectionGuard(child.clone());
                            if stream.set_read_timeout(Some(Duration::from_secs(3))).is_err()
                                || stream.set_write_timeout(Some(Duration::from_secs(3))).is_err() { return; }
                            let response = match read_request(&mut stream, &child, config.port, generation) {
                                Ok(request) => handle_request(request, &child, generation, &next_dispatch), Err(response) => response,
                            };
                            let _ = send_response(&mut stream, response);
                        });
                        if spawn.is_err() { core.connections.fetch_sub(1, Ordering::SeqCst); }
                    }
                    Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => thread::sleep(Duration::from_millis(20)),
                    Err(_) => { core.diagnostics.lock().unwrap().0 = Some("O servidor MCP interrompeu a conexão local. Desative e ative novamente.".into()); break; }
                }
            }
            if core.generation.load(Ordering::SeqCst) == generation { core.running.store(false, Ordering::SeqCst); }
        }).map_err(io_error)?;
        *self.listener.lock().unwrap() = Some(handle);
        Ok(())
    }
    fn configure(&self, config: Configuration, dispatch: Dispatch) -> Result<Status, String> {
        if config.port < 1024 { return Err(error("DataError", "A porta MCP deve estar entre 1024 e 65535.")); }
        let _lane = self.configure_lane.lock().unwrap();
        atomic_write(&self.root.join("mcp-settings.json"), &serde_json::to_vec(&config).map_err(|e| error("DataError", e))?)?;
        self.stop_listener(); *self.core.configuration.lock().unwrap() = config;
        self.core.diagnostics.lock().unwrap().0 = None;
        if let Err(message) = self.start(dispatch) { self.core.running.store(false, Ordering::SeqCst); self.core.diagnostics.lock().unwrap().0 = Some(message); }
        Ok(self.core.status())
    }
    fn rotate(&self, dispatch: Dispatch) -> Result<Status, String> {
        let _lane = self.configure_lane.lock().unwrap();
        let token = fresh_token()?;
        private_write(&self.root.join("mcp-token"), token.as_bytes())?;
        self.stop_listener(); *self.core.token.lock().unwrap() = token;
        self.core.diagnostics.lock().unwrap().0 = None;
        if let Err(message) = self.start(dispatch) { self.core.running.store(false, Ordering::SeqCst); self.core.diagnostics.lock().unwrap().0 = Some(message); }
        Ok(self.core.status())
    }
}
impl Drop for McpState { fn drop(&mut self) { self.stop_listener(); } }
struct ConnectionGuard(Arc<Core>);
impl Drop for ConnectionGuard { fn drop(&mut self) { self.0.connections.fetch_sub(1, Ordering::SeqCst); } }

struct Request { method: String, body: Vec<u8>, client: Option<Client> }
struct Response { status: u16, body: Vec<u8>, extra: String, events: bool }
impl Response {
    fn message(status: u16, message: &str) -> Self { Self::json(status, json!({"error":message})) }
    fn json(status: u16, value: Value) -> Self { Self { status, body: serde_json::to_vec(&value).unwrap(), extra: String::new(), events: false } }
    fn empty(status: u16) -> Self { Self { status, body: vec![], extra: String::new(), events: false } }
}
fn equal_secret(expected: &[u8], received: &[u8]) -> bool {
    if expected.len() != received.len() { return false; }
    expected.iter().zip(received).fold(0u8, |acc, (a,b)| acc | (a ^ b)) == 0
}
fn header_error(status: u16, message: &str) -> Response { Response::message(status, message) }
fn check_headers(method: &str, path: &str, headers: &HashMap<String,String>, core: &Core, port: u16, generation: u64) -> Result<usize, Response> {
    if !core.running.load(Ordering::SeqCst) || core.generation.load(Ordering::SeqCst) != generation { return Err(header_error(503, "MCP is stopped.")); }
    if path != "/mcp" { return Err(header_error(404, "Unknown endpoint.")); }
    let allowed_host = [format!("127.0.0.1:{port}"), format!("localhost:{port}")];
    if !headers.get("host").is_some_and(|host| allowed_host.contains(host)) { return Err(header_error(403, "Invalid Host.")); }
    if headers.get("origin").is_some_and(|origin| !allowed_host.iter().any(|host| origin == &format!("http://{host}"))) { return Err(header_error(403, "Invalid Origin.")); }
    let token = core.token.lock().unwrap();
    if token.is_empty() || !headers.get("authorization").and_then(|value| value.strip_prefix("Bearer "))
        .is_some_and(|value| equal_secret(token.as_bytes(), value.as_bytes())) {
        let mut response = header_error(401, "Bearer authentication required."); response.extra = "WWW-Authenticate: Bearer realm=\"Oficina CAM\"\r\n".into(); return Err(response);
    }
    if headers.get("mcp-protocol-version").is_some_and(|version| !PROTOCOLS.contains(&version.as_str())) { return Err(header_error(400, "Unsupported MCP protocol version.")); }
    if headers.contains_key("transfer-encoding") || headers.contains_key("expect") { return Err(header_error(400, "Unsupported HTTP request framing.")); }
    if method != "POST" { let mut response = Response::empty(405); response.extra = "Allow: POST\r\n".into(); return Err(response); }
    if !headers.get("content-type").is_some_and(|value| value.split(';').next().unwrap_or("").trim().eq_ignore_ascii_case("application/json")) { return Err(header_error(415, "Content-Type must be application/json.")); }
    let media: Vec<&str> = headers.get("accept").map(|value| value.split(',').map(|part| part.split(';').next().unwrap_or("").trim()).collect()).unwrap_or_default();
    if !media.contains(&"application/json") || !media.contains(&"text/event-stream") { return Err(header_error(406, "Accept must include application/json and text/event-stream.")); }
    let length = headers.get("content-length").ok_or_else(|| header_error(411, "Content-Length required."))?;
    if length.is_empty() || !length.bytes().all(|b| b.is_ascii_digit()) { return Err(header_error(400, "Invalid Content-Length.")); }
    let length = length.parse::<usize>().map_err(|_| header_error(413, "Request too large."))?;
    if length > MAX_BODY { return Err(header_error(413, "Request exceeds 36 MiB.")); }
    Ok(length)
}
fn read_request(stream: &mut TcpStream, core: &Core, port: u16, generation: u64) -> Result<Request, Response> {
    let mut bytes = Vec::with_capacity(4096); let deadline = Instant::now() + Duration::from_secs(15);
    let (head_length, method, length, client) = loop {
        let mut parsed_headers = [httparse::EMPTY_HEADER; 64];
        let mut parsed = httparse::Request::new(&mut parsed_headers);
        match parsed.parse(&bytes) {
            Ok(httparse::Status::Complete(head_length)) => {
                if head_length > MAX_HEADER || parsed.version != Some(1) { return Err(header_error(400, "Invalid HTTP headers.")); }
                let mut headers = HashMap::new();
                for header in parsed.headers.iter() {
                    let value = std::str::from_utf8(header.value).map_err(|_| header_error(400, "Invalid HTTP header value."))?.trim().to_owned();
                    if headers.insert(header.name.to_ascii_lowercase(), value).is_some() { return Err(header_error(400, "Duplicate HTTP header.")); }
                }
                let method = parsed.method.unwrap_or("").to_owned();
                let length = check_headers(&method, parsed.path.unwrap_or(""), &headers, core, port, generation)?;
                let client = if let Some(key) = headers.get("mcp-session-id") {
                    let clients = core.clients.lock().unwrap();
                    let Some(client) = clients.get(key).filter(|c| c.expires_at > now()) else {
                        return Err(header_error(404, "Unknown or expired MCP session."));
                    };
                    Some(*client)
                } else { None };
                break (head_length, method, length, client);
            }
            Ok(httparse::Status::Partial) => {
                if bytes.len() >= MAX_HEADER { return Err(header_error(431, "HTTP headers too large.")); }
                if Instant::now() >= deadline { return Err(header_error(408, "Request timeout.")); }
                let mut part = [0u8; 4096];
                let count = stream.read(&mut part).map_err(|_| header_error(408, "Request timeout."))?;
                if count == 0 { return Err(header_error(400, "Incomplete HTTP headers.")); }
                bytes.extend_from_slice(&part[..count]);
            }
            Err(_) => return Err(header_error(400, "Malformed HTTP request.")),
        }
    };
    if bytes.len() > head_length + length { return Err(header_error(400, "Unexpected trailing data.")); }
    while bytes.len() < head_length + length {
        if Instant::now() >= deadline { return Err(header_error(408, "Request timeout.")); }
        let mut part = [0u8; 16384]; let remaining = (head_length + length - bytes.len()).min(part.len());
        let count = stream.read(&mut part[..remaining]).map_err(|_| header_error(408, "Request timeout."))?;
        if count == 0 { return Err(header_error(400, "Incomplete request body.")); }
        bytes.extend_from_slice(&part[..count]);
    }
    Ok(Request { method, client, body: bytes.split_off(head_length) })
}
fn rpc_error(id: Value, code: i32, message: &str) -> Response { Response::json(200, json!({"jsonrpc":"2.0","id":id,"error":{"code":code,"message":message}})) }
fn handle_request(request: Request, core: &Core, generation: u64, dispatch: &Dispatch) -> Response {
    if !core.running.load(Ordering::SeqCst) || core.generation.load(Ordering::SeqCst) != generation { return Response::message(503, "MCP is stopped or reconfigured."); }
    if request.method != "POST" { return Response::empty(405); }
    let input: Value = match serde_json::from_slice(&request.body) { Ok(input) => input, Err(_) => return rpc_error(Value::Null, -32700, "Parse error") };
    if !input.is_object() || input["jsonrpc"] != "2.0" || !input["method"].is_string()
        || input.get("id").is_some_and(|id| !id.is_null() && !id.is_string() && !id.is_number())
        || input.get("params").is_some_and(|params| !params.is_object()) { return rpc_error(Value::Null, -32600, "Invalid Request"); }
    let method = input["method"].as_str().unwrap();
    if !input.as_object().unwrap().contains_key("id") { return Response::empty(202); }
    let id = input["id"].clone(); let params = &input["params"];
    let mut session_header = String::new();
    let mut progress = None;
    let result = match method {
        "initialize" => {
            let Some(version) = params["protocolVersion"].as_str() else { return rpc_error(id, -32602, "protocolVersion is required"); };
            let Ok(secret) = fresh_token() else { return Response::message(503, "Session unavailable."); };
            let mut clients = core.clients.lock().unwrap();
            clients.retain(|_, client| client.expires_at > now());
            if clients.len() >= 64 || core.generation.load(Ordering::SeqCst) != generation {
                return Response::message(503, "Session unavailable.");
            }
            session_header = format!("Mcp-Session-Id: {secret}\r\n");
            clients.insert(secret, Client { owner: core.sequence.fetch_add(1, Ordering::SeqCst), expires_at: now() + 1_800_000 });
            json!({"protocolVersion":if PROTOCOLS.contains(&version) {version} else {PROTOCOL},
                "capabilities":{"tools":{"listChanged":false}},"serverInfo":{"name":"oficina-cam","version":env!("CARGO_PKG_VERSION")},
                "instructions":"Operate only on explicit project IDs and revisions. Units are millimeters and mm/min. Read the CAM schemas before editing. Long calculations return job IDs. This server does not control a CNC machine."})
        }
        "ping" => json!({}),
        "tools/list" => json!({"tools":catalog()}),
        "tools/call" => {
            let Some(name) = params["name"].as_str() else { return rpc_error(id, -32602, "Tool name is required"); };
            if !catalog().iter().any(|tool| tool["name"].as_str() == Some(name)) { return rpc_error(id, -32602, "Unknown tool"); }
            let args = params.get("arguments").cloned().unwrap_or_else(|| json!({}));
            if !args.is_object() { return rpc_error(id, -32602, "Expected an arguments object"); }
            let versioned = args.get("contractVersion").is_some() || args.get("draftId").is_some()
                || matches!(name, "get_capabilities"|"begin_draft"|"import_model"|"set_resources"|"set_fixtures"|"analyze_geometry"|"list_features"
                    |"propose_plan"|"validate_plan"|"apply_plan"|"simulate_plan"|"get_report"|"commit_draft"|"discard_draft"
                    |"list_posts"|"prepare_release");
            if versioned && request.client.is_none_or(|c| c.expires_at <= now()) {
                return rpc_error(id, -32602, "Initialize and supply Mcp-Session-Id");
            }
            if let Some(token) = params["_meta"].get("progressToken") {
                if !token.is_number() && !token.as_str().is_some_and(|s| s.len() <= 256) {
                    return rpc_error(id, -32602, "Invalid progress token");
                }
                progress = Some(token);
            }
            let reply = core.call(generation, request.client, dispatch, name, args, CALL_TIMEOUT);
            if reply["protocolError"] == true { return rpc_error(id, -32602, "Invalid tool arguments"); }
            reply
        }
        _ => return rpc_error(id, -32601, "Method not found"),
    };
    let mut response = Response::json(200, json!({"jsonrpc":"2.0","id":id,"result":result}));
    response.extra = session_header;
    // Acknowledge job submission (or a poll) on this request only. Subsequent
    // work has its own lifecycle and is never tied to the HTTP connection.
    if let Some(token) = progress.filter(|_| result["structuredContent"]["jobId"].is_string()) {
        let info = &result["structuredContent"]["progress"];
        let mut params = json!({"progressToken":token,"progress":info["completed"].as_u64().unwrap_or(0)});
        if let Some(total) = info["total"].as_u64().filter(|t| *t > 0) { params["total"] = json!(total); }
        let notice = json!({"jsonrpc":"2.0","method":"notifications/progress","params":params});
        response.body = format!("data: {notice}\n\ndata: {}\n\n", String::from_utf8_lossy(&response.body)).into_bytes();
        response.events = true;
    }
    response
}
fn send_response(stream: &mut TcpStream, response: Response) -> std::io::Result<()> {
    let reason = match response.status { 200=>"OK",202=>"Accepted",400=>"Bad Request",401=>"Unauthorized",403=>"Forbidden",404=>"Not Found",405=>"Method Not Allowed",406=>"Not Acceptable",408=>"Request Timeout",411=>"Length Required",413=>"Content Too Large",415=>"Unsupported Media Type",431=>"Request Header Fields Too Large",503=>"Service Unavailable",_=>"Error" };
    let content_type = if response.events { "text/event-stream" } else { "application/json" };
    write!(stream,"HTTP/1.1 {} {}\r\nContent-Type: {content_type}\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n{}\r\n",response.status,reason,response.body.len(),response.extra)?;
    stream.write_all(&response.body)
}
fn app_dispatch(app: tauri::AppHandle) -> Dispatch {
    Arc::new(move |request| app.emit_to("main", "mcp-tool-call", request).map_err(|_| error("OperationError", "Interface MCP indisponível.")))
}
#[tauri::command]
pub fn mcp_status(state: State<'_, McpState>) -> Status { state.core.status() }
#[tauri::command]
pub fn mcp_configure(app: tauri::AppHandle, state: State<'_, McpState>, enabled: bool, port: u16, allow_changes: bool) -> Result<Status,String> {
    state.configure(Configuration { enabled, port, allow_changes }, app_dispatch(app))
}
#[tauri::command]
pub fn mcp_rotate_token(app: tauri::AppHandle, state: State<'_, McpState>) -> Result<Status,String> { state.rotate(app_dispatch(app)) }
#[tauri::command]
pub fn mcp_claim(state: State<'_, McpState>, request_id: String) -> bool { state.core.claim(&request_id) }
#[tauri::command]
pub fn mcp_complete(state: State<'_, McpState>, request_id: String, result: Value) -> Result<bool,String> { state.core.complete(&request_id, result) }

#[cfg(test)]
mod tests {
    use super::*;
    use std::net::Shutdown;

    fn free_port() -> u16 { TcpListener::bind((Ipv4Addr::LOCALHOST,0)).unwrap().local_addr().unwrap().port() }
    fn fixture() -> (tempfile::TempDir, McpState) {
        let root=tempfile::tempdir().unwrap(); let state=McpState::new(root.path().to_owned()); (root,state)
    }
    fn echo_dispatch(core: Arc<Core>) -> Dispatch {
        Arc::new(move |request| {
            assert!(core.claim(&request.request_id));
            let result=json!({"content":[{"type":"text","text":"completed"}],"structuredContent":{"tool":request.name,"arguments":request.arguments,"allowChanges":request.allow_changes}});
            assert!(core.complete(&request.request_id,result)?);
            Ok(())
        })
    }
    fn request_text(port:u16,token:&str,method:&str,body:&str,extra:&str)->String {
        format!("{method} /mcp HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nAuthorization: Bearer {token}\r\nAccept: application/json, text/event-stream\r\nContent-Type: application/json\r\nContent-Length: {}\r\n{extra}\r\n{body}",body.len())
    }
    fn exchange(port:u16,request:String)->(u16,Value) {
        let mut stream=TcpStream::connect((Ipv4Addr::LOCALHOST,port)).unwrap();
        stream.set_read_timeout(Some(Duration::from_secs(5))).unwrap();
        stream.write_all(request.as_bytes()).unwrap(); stream.shutdown(Shutdown::Write).unwrap();
        let mut response=String::new();stream.read_to_string(&mut response).unwrap();
        let (head,body)=response.split_once("\r\n\r\n").unwrap();
        (head.split_whitespace().nth(1).unwrap().parse().unwrap(),if body.is_empty(){Value::Null}else{serde_json::from_str(body).unwrap()})
    }
    fn rpc(port:u16,token:&str,input:Value)->(u16,Value) { exchange(port,request_text(port,token,"POST",&input.to_string(),"MCP-Protocol-Version: 2025-11-25\r\n")) }
    fn read_tool()->String { catalog().iter().find(|tool|tool["annotations"]["readOnlyHint"]==true).unwrap()["name"].as_str().unwrap().to_owned() }
    fn write_tool()->String { catalog().iter().find(|tool|tool["annotations"]["readOnlyHint"]!=true).unwrap()["name"].as_str().unwrap().to_owned() }

    #[test]
    fn authenticated_sessions_are_separate_bounded_and_generation_scoped() {
        let (_root, state) = fixture();
        let port = free_port();
        let config = Configuration { enabled: true, port, allow_changes: true };
        let core = state.core.clone();
        let dispatch: Dispatch = Arc::new(move |req| {
            let owner = req.owner.expect("missing authenticated session");
            assert!(req.session_expires_at.unwrap() > now());
            assert!(core.claim(&req.request_id));
            core.complete(&req.request_id, json!({"content":[],"structuredContent":{"owner":owner}}))?;
            Ok(())
        });
        let token = state.configure(config.clone(), dispatch.clone()).unwrap().token;
        let initialize = || {
            let mut stream = TcpStream::connect((Ipv4Addr::LOCALHOST, port)).unwrap();
            let body = json!({"jsonrpc":"2.0","method":"initialize","id":1,"params":{"protocolVersion":PROTOCOL}});
            stream.write_all(request_text(port, &token, "POST", &body.to_string(), "").as_bytes()).unwrap();
            let mut response = String::new();
            stream.read_to_string(&mut response).unwrap();
            let secret = response.lines().find_map(|line| line.strip_prefix("Mcp-Session-Id: ")).unwrap().to_owned();
            assert!(token_valid(&secret));
            assert!(!response.split_once("\r\n\r\n").unwrap().1.contains(&secret));
            secret
        };
        let first = initialize();
        let second = initialize();
        let body = json!({"jsonrpc":"2.0","method":"tools/call","id":2,
            "params":{"name":"get_capabilities","arguments":{"contractVersion":2}}}).to_string();
        let ask = |secret: &str| exchange(port, request_text(port, &token, "POST", &body,
            &format!("Mcp-Session-Id: {secret}\r\n")));
        assert_ne!(first, second);
        assert_ne!(ask(&first).1["result"], ask(&second).1["result"]);
        assert_eq!(ask(&first).1["result"], ask(&first).1["result"]);
        assert_eq!(exchange(port, request_text(port, &token, "POST", &body, "")).1["error"]["code"], -32602);
        assert_eq!(ask("unissued").0, 404);
        state.core.clients.lock().unwrap().get_mut(&first).unwrap().expires_at = now();
        assert_eq!(ask(&first).0, 404);
        state.configure(config, dispatch).unwrap();
        assert_eq!(ask(&second).0, 404);
    }

    #[test]
    fn settings_and_secret_are_local_and_restart_waits_for_ui() {
        let (root,state)=fixture();let before=state.core.status();
        assert!(!before.enabled);assert!(!before.running);assert!(!before.allow_changes);assert_eq!(before.port,DEFAULT_PORT);assert!(token_valid(&before.token));
        let port=free_port();state.configure(Configuration{enabled:true,port,allow_changes:false},echo_dispatch(state.core.clone())).unwrap();
        let token=state.core.status().token;drop(state);
        let restored=McpState::new(root.path().to_owned());let status=restored.core.status();
        assert!(status.enabled);assert!(!status.running,"listener waits for the frontend broker to register");assert_eq!(status.token,token);assert_eq!(status.port,port);
        let text=fs::read_to_string(root.path().join("mcp-settings.json")).unwrap();assert!(!text.contains(&token));assert!(!root.path().join("settings.json").exists());
        #[cfg(unix)]{use std::os::unix::fs::PermissionsExt;assert_eq!(fs::metadata(root.path().join("mcp-token")).unwrap().permissions().mode()&0o777,0o600);}
    }
    #[test]
    fn wire_initialization_catalog_calls_and_read_only_permissions() {
        let (_root,state)=fixture();let port=free_port();
        let status=state.configure(Configuration{enabled:true,port,allow_changes:false},echo_dispatch(state.core.clone())).unwrap();assert!(status.running);let token=status.token;
        let (code,value)=rpc(port,&token,json!({"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","clientInfo":{"name":"wire-test","version":"1"},"capabilities":{}}}));
        assert_eq!(code,200);assert_eq!(value["result"]["protocolVersion"],PROTOCOL);assert_eq!(value["result"]["capabilities"]["tools"]["listChanged"],false);assert!(!value.to_string().contains(&token));
        assert_eq!(rpc(port,&token,json!({"jsonrpc":"2.0","method":"notifications/initialized"})).0,202);
        let (_,listed)=rpc(port,&token,json!({"jsonrpc":"2.0","id":"list","method":"tools/list"}));assert_eq!(listed["result"]["tools"],Value::Array(catalog()));
        let (_,read)=rpc(port,&token,json!({"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":read_tool(),"arguments":{"projectId":"A"}}}));
        assert_eq!(read["result"]["structuredContent"]["arguments"]["projectId"],"A");assert_eq!(read["result"]["structuredContent"]["allowChanges"],false);
        let (_,denied)=rpc(port,&token,json!({"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":write_tool(),"arguments":{}}}));assert_eq!(denied["result"]["isError"],true);
        assert_eq!(state.core.status().last_request.unwrap().state,"denied");
        state.configure(Configuration{enabled:true,port,allow_changes:true},echo_dispatch(state.core.clone())).unwrap();
        let (_,allowed)=rpc(port,&token,json!({"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":write_tool(),"arguments":{}}}));assert_eq!(allowed["result"]["structuredContent"]["allowChanges"],true);
        assert_eq!(exchange(port,request_text(port,&token,"GET","","")).0,405);
    }
    #[test]
    fn nc_policy_and_project_ids_are_enforced_on_the_wire() {
        let (_root, state) = fixture();
        let port = free_port();
        let core = state.core.clone();
        let dispatch: Dispatch = Arc::new(move |request| {
            assert!(core.claim(&request.request_id));
            assert_eq!(request.generation, core.generation.load(Ordering::SeqCst));
            let mut data = json!({"artifactId":"project-copy","kind":"ofcam","name":"part.ofcam","mimeType":"application/json",
                "projectId":"A","revision":7,"byteLength":12,"nextOffset":0,"createdAt":1,"expiresAt":1000,"extra":"M30"});
            match request.name.as_str() {
                "export_project" => {
                    if request.arguments["projectId"] == "legacy" { data.as_object_mut().unwrap().remove("kind"); }
                }
                "read_artifact" => {
                    assert_eq!(request.arguments["artifactId"], "project-copy");
                    data["text"] = json!("project data");
                    data["offset"] = json!(0);
                    data["nextOffset"] = json!(12);
                    data["eof"] = json!(true);
                    if request.arguments["offset"] == 8 {
                        data["kind"] = json!("nc");
                        data["text"] = json!("M30");
                    }
                }
                _ => panic!("forbidden tool reached the desktop"),
            }
            let mut reply = json!({"content":[{"type":"text","text":"M30"}],"structuredContent":data});
            if request.arguments["projectId"] == "error" {
                reply["isError"] = json!(true);
                reply["structuredContent"]["error"] = json!({"code":"INVALID_ARGUMENT","message":"M30"});
            }
            assert!(core.complete(&request.request_id, reply).unwrap());
            Ok(())
        });
        let call = |token: &str, name: &str, args: Value| {
            let (status, body) = rpc(port, token, json!({"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":name,"arguments":args}}));
            assert_eq!(status, 200);
            assert!(!body.to_string().contains("M30"));
            body["result"].clone()
        };
        for allow_changes in [false, true] {
            let status = state.configure(Configuration { enabled:true, port, allow_changes }, dispatch.clone()).unwrap();
            let token = &status.token;
            for args in [json!({"projectId":"A"}), json!({"projectId":"A","approved":true,"role":"operator"})] {
                let denied = call(token, "export_gcode", args);
                assert_eq!(denied["isError"], true);
                assert_eq!(denied["structuredContent"]["error"]["code"], "NC_ACCESS_DENIED");
                assert!(denied["structuredContent"].get("artifactId").is_none());
            }
            let read = json!({"artifactId":"project-copy"});
            assert_eq!(call(token, "read_artifact", read.clone())["structuredContent"]["error"]["code"], "ARTIFACT_NOT_FOUND");
            assert_eq!(call(token, "export_project", json!({"projectId":"legacy"}))["isError"], true);
            let error = call(token, "export_project", json!({"projectId":"error"}));
            assert_eq!(error["structuredContent"]["error"]["code"], "INVALID_ARGUMENT");
            assert_eq!(call(token, "export_project", json!({"projectId":"A"}))["structuredContent"]["artifactId"], "project-copy");
            assert_eq!(call(token, "read_artifact", read.clone())["structuredContent"]["text"], "project data");
            let wrong = call(token, "read_artifact", json!({"artifactId":"project-copy","offset":8}));
            assert_eq!(wrong["structuredContent"]["error"]["code"], "NC_ACCESS_DENIED");
        }
        let old_token = state.core.status().token;
        let rotated = state.rotate(dispatch).unwrap();
        assert_eq!(rpc(port, &old_token, json!({"jsonrpc":"2.0","id":1,"method":"ping"})).0, 401);
        assert_eq!(call(&rotated.token, "read_artifact", json!({"artifactId":"project-copy"}))["isError"], true);
    }
    #[test]
    fn http_rejects_auth_origin_host_framing_and_oversized_body_before_dispatch() {
        let (_root,state)=fixture();let port=free_port();let status=state.configure(Configuration{enabled:true,port,allow_changes:true},Arc::new(|_|panic!("rejected request reached frontend"))).unwrap();
        let body=json!({"jsonrpc":"2.0","id":1,"method":"ping"}).to_string();let valid=request_text(port,&status.token,"POST",&body,"");
        for (request,expected) in [
            (valid.replace(&status.token,"wrong"),401),
            (valid.replace(&format!("Host: 127.0.0.1:{port}"),&format!("Host: evil.example:{port}")),403),
            (request_text(port,&status.token,"POST",&body,"Origin: https://evil.example\r\n"),403),
            (request_text(port,&status.token,"POST",&body,"Origin: null\r\n"),403),
            (request_text(port,&status.token,"POST",&body,"Content-Length: 1\r\n"),400),
            (request_text(port,&status.token,"POST",&body,"Transfer-Encoding: chunked\r\n"),400),
            (request_text(port,&status.token,"POST",&body,"MCP-Protocol-Version: unknown\r\n"),400),
            (valid.replace(&format!("Content-Length: {}",body.len()),&format!("Content-Length: {}",MAX_BODY+1)),413),
            (valid.replace("Accept: application/json, text/event-stream","Accept: text/html"),406),
            (valid.replace("Content-Type: application/json","Content-Type: text/plain"),415),
            (valid.replace("POST /mcp","POST /mcp?token=wrong"),404),
        ] { assert_eq!(exchange(port,request).0,expected); }
        assert_eq!(exchange(port,request_text(port,&status.token,"POST",&body,&format!("Origin: http://127.0.0.1:{port}\r\n"))).0,200);
        assert!(state.core.status().last_request.is_none());
    }
    #[test]
    fn malformed_rpc_and_unknown_tools_do_not_dispatch() {
        let (_root,state)=fixture();let port=free_port();let status=state.configure(Configuration{enabled:true,port,allow_changes:true},Arc::new(|_|panic!("invalid RPC dispatched"))).unwrap();
        let (_,bad)=exchange(port,request_text(port,&status.token,"POST","{", ""));assert_eq!(bad["error"]["code"],-32700);
        for input in [json!([]),json!({"jsonrpc":"1.0","id":1,"method":"ping"}),json!({"jsonrpc":"2.0","id":{},"method":"ping"})] {assert_eq!(rpc(port,&status.token,input).1["error"]["code"],-32600);}
        assert_eq!(rpc(port,&status.token,json!({"jsonrpc":"2.0","id":1,"method":"execute"})).1["error"]["code"],-32601);
        assert_eq!(rpc(port,&status.token,json!({"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"shell"}})).1["error"]["code"],-32602);
        assert!(state.core.status().last_request.is_none());
    }
    #[test]
    fn rotation_revokes_old_credentials_and_unavailable_port_is_reported() {
        let (_root,state)=fixture();let port=free_port();let initial=state.configure(Configuration{enabled:true,port,allow_changes:false},echo_dispatch(state.core.clone())).unwrap();
        let rotated=state.rotate(echo_dispatch(state.core.clone())).unwrap();assert!(rotated.running);assert_ne!(rotated.token,initial.token);
        assert_eq!(rpc(port,&initial.token,json!({"jsonrpc":"2.0","id":1,"method":"ping"})).0,401);
        assert_eq!(rpc(port,&rotated.token,json!({"jsonrpc":"2.0","id":1,"method":"ping"})).0,200);
        let occupied=TcpListener::bind((Ipv4Addr::LOCALHOST,0)).unwrap();let unavailable=state.configure(Configuration{enabled:true,port:occupied.local_addr().unwrap().port(),allow_changes:false},echo_dispatch(state.core.clone())).unwrap();
        assert!(unavailable.enabled);assert!(!unavailable.running);assert!(unavailable.error.unwrap().contains("porta MCP"));
        assert!(state.configure(Configuration{enabled:true,port:80,allow_changes:false},echo_dispatch(state.core.clone())).is_err());
    }
    #[test]
    fn stopped_and_expired_requests_cannot_be_claimed_or_completed() {
        let (_root,state)=fixture();state.core.running.store(true,Ordering::SeqCst);let generation=state.core.generation.load(Ordering::SeqCst);
        let (sent,received)=mpsc::channel();let dispatcher:Dispatch=Arc::new(move|request|{sent.send(request.request_id).unwrap();Ok(())});
        let core=state.core.clone();let caller=thread::spawn(move||core.call(generation,None,&dispatcher,&read_tool(),json!({}),Duration::from_secs(2)));
        let id=received.recv_timeout(Duration::from_secs(1)).unwrap();state.core.stop();let result=caller.join().unwrap();assert_eq!(result["isError"],true);
        assert!(!state.core.claim(&id));assert!(!state.core.complete(&id,json!({"content":[]})).unwrap());
        state.core.running.store(true,Ordering::SeqCst);let (sent,received)=mpsc::channel();let dispatcher:Dispatch=Arc::new(move|request|{sent.send(request.request_id).unwrap();Ok(())});
        let timed=state.core.call(state.core.generation.load(Ordering::SeqCst),None,&dispatcher,&read_tool(),json!({}),Duration::from_millis(10));let expired=received.recv().unwrap();assert_eq!(timed["isError"],true);assert!(!state.core.claim(&expired));assert!(state.core.pending.lock().unwrap().is_empty());
    }
    #[test]
    fn reply_requires_single_claim_and_has_bounded_content() {
        let (_root,state)=fixture();state.core.running.store(true,Ordering::SeqCst);let generation=state.core.generation.load(Ordering::SeqCst);let (tx,rx)=mpsc::channel();
        state.core.pending.lock().unwrap().insert("test".into(),Pending{sender:tx,generation,claimed:false,deadline:Instant::now()+Duration::from_secs(5)});
        assert!(!state.core.complete("test",json!({"content":[]})).unwrap());assert!(state.core.claim("test"));assert!(!state.core.claim("test"));
        assert!(state.core.complete("test",json!({"unexpected":[]})).is_err());
        assert!(state.core.complete("test",json!({"content":[{"type":"text","text":"x".repeat(MAX_RESULT)}]})).unwrap());
        assert_eq!(rx.recv().unwrap()["isError"],true,"oversized results return an immediate bounded MCP error");assert!(!state.core.complete("test",json!({"content":[]})).unwrap());
    }
    #[test]
    fn slow_connections_are_bounded_and_stale_requests_do_not_dispatch() {
        let (_root,state)=fixture();let port=free_port();let status=state.configure(Configuration{enabled:true,port,allow_changes:false},echo_dispatch(state.core.clone())).unwrap();
        let sockets:Vec<_>=(0..MAX_CONNECTIONS).map(|_|TcpStream::connect((Ipv4Addr::LOCALHOST,port)).unwrap()).collect();
        let deadline=Instant::now()+Duration::from_secs(2);
        while state.core.connections.load(Ordering::SeqCst)<MAX_CONNECTIONS && Instant::now()<deadline {thread::sleep(Duration::from_millis(10));}
        assert_eq!(state.core.connections.load(Ordering::SeqCst),MAX_CONNECTIONS);
        // No body is uploaded for rejected excess clients.
        let mut extra=TcpStream::connect((Ipv4Addr::LOCALHOST,port)).unwrap();extra.set_read_timeout(Some(Duration::from_secs(2))).unwrap();let mut text=String::new();extra.read_to_string(&mut text).unwrap();assert!(text.starts_with("HTTP/1.1 503"));
        drop(sockets);let old_generation=state.core.generation.load(Ordering::SeqCst);state.core.stop();
        let no_dispatch:Dispatch=Arc::new(|_|panic!("stale call dispatched"));
        let response=handle_request(Request{method:"POST".into(),client:None,body:json!({"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":read_tool()}}).to_string().into_bytes()},&state.core,old_generation,&no_dispatch);
        assert_eq!(response.status,503);assert!(token_valid(&status.token));
    }
    #[test]
    fn fragmented_http_headers_and_body_wait_for_remaining_bytes() {
        let (_root,state)=fixture();let port=free_port();
        let status=state.configure(Configuration{enabled:true,port,allow_changes:false},echo_dispatch(state.core.clone())).unwrap();
        let body=json!({"jsonrpc":"2.0","id":"fragmented","method":"tools/call","params":{"name":read_tool(),"arguments":{"projectId":"fragmented-project"}}}).to_string();
        let request=request_text(port,&status.token,"POST",&body,"");let header_end=request.find("\r\n\r\n").unwrap()+4;
        let mut stream=TcpStream::connect((Ipv4Addr::LOCALHOST,port)).unwrap();stream.set_read_timeout(Some(Duration::from_secs(5))).unwrap();
        stream.write_all(&request.as_bytes()[..12]).unwrap();
        let deadline=Instant::now()+Duration::from_secs(2);
        while state.core.connections.load(Ordering::SeqCst)!=1 && Instant::now()<deadline {thread::sleep(Duration::from_millis(10));}
        thread::sleep(Duration::from_millis(60));
        assert_eq!(state.core.connections.load(Ordering::SeqCst),1,"an incomplete header waits rather than closing with WouldBlock");
        let split=header_end+body.len()/2;stream.write_all(&request.as_bytes()[12..split]).unwrap();
        thread::sleep(Duration::from_millis(60));
        assert_eq!(state.core.connections.load(Ordering::SeqCst),1,"a partially uploaded body also remains bounded and open");
        assert!(state.core.status().last_request.is_none(),"no tool dispatch before the complete body is received");
        stream.write_all(&request.as_bytes()[split..]).unwrap();stream.shutdown(Shutdown::Write).unwrap();
        let mut response=String::new();stream.read_to_string(&mut response).unwrap();let (head,body)=response.split_once("\r\n\r\n").unwrap();
        assert!(head.starts_with("HTTP/1.1 200"));let value:Value=serde_json::from_str(body).unwrap();
        assert_eq!(value["id"],"fragmented");assert_eq!(value["result"]["structuredContent"]["arguments"]["projectId"],"fragmented-project");
    }
}
