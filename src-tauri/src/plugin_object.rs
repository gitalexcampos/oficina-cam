//! Public, conditional project objects only. The webview owns consent. The
//! native side independently restricts the installed slot, route and wire.
use base64::{engine::general_purpose::STANDARD, Engine};
use ring::signature::{UnparsedPublicKey, ECDSA_P256_SHA256_FIXED};
use serde::Deserialize;
use serde_json::{json, value::RawValue, Value};
use sha2::{Digest, Sha256};
use futures_util::future::{AbortHandle, Abortable};
use std::{collections::VecDeque, net::IpAddr, path::PathBuf, sync::Mutex, time::Duration};
use tauri::{ipc::{InvokeBody, Request, Response}, Manager};

const LIMIT: usize = 65 * 1024 * 1024;
const WAIT: Duration = Duration::from_secs(20);
static ACTIVE: Mutex<Option<(String, AbortHandle)>> = Mutex::new(None);
static SPENT: Mutex<VecDeque<String>> = Mutex::new(VecDeque::new());
struct Guard;
impl Drop for Guard {
    fn drop(&mut self) { if let Ok(mut active) = ACTIVE.lock() { *active = None; } }
}
// Commands can arrive out of order. Remember cancellations that won the
// race with admission as well as the most recent completed attempt IDs.
fn spend(attempt: &str) -> bool {
    let Ok(mut spent) = SPENT.lock() else { return false; };
    if spent.iter().any(|s| s == attempt) { return false; }
    if spent.len() >= 64 { spent.pop_front(); }
    spent.push_back(attempt.to_owned());
    true
}
#[tauri::command]
pub fn cancel_plugin_object(attempt: String) {
    if !hex(&attempt, 32) { return; }
    if let Ok(active) = ACTIVE.lock() {
        spend(&attempt);
        if let Some((id, handle)) = active.as_ref() {
            if id == &attempt { handle.abort(); }
        }
    }
}

#[derive(Deserialize, Clone)]
#[serde(deny_unknown_fields)]
struct Object {
    token: String, id: String, action: String, identity: String, method: String,
    account: String, folder: String, name: String, r#match: String, digest: String, request: String,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Package<'a> {
    format: String,
    #[serde(borrow)] manifest: &'a RawValue,
    public_key: String, signature: String,
    #[serde(borrow, rename = "files")] _files: &'a RawValue,
}
fn hex(v: &str, n: usize) -> bool {
    v.len() == n && v.bytes().all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
}
fn segment(v: &str) -> bool {
    (1..=48).contains(&v.len()) && v.as_bytes()[0].is_ascii_alphanumeric()
        && v.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
}
fn etag(v: &str) -> bool {
    v.strip_prefix('"').and_then(|s| s.strip_suffix('"')).is_some_and(segment)
}
fn valid(o: &Object, bytes: usize) -> bool {
    hex(&o.token, 32) && hex(&o.identity, 64) && segment(&o.account) && segment(&o.folder) && segment(&o.name)
        && match o.method.as_str() {
            "HEAD" | "GET" => bytes == 0 && o.r#match.is_empty() && o.request.is_empty() && o.digest.is_empty(),
            "PUT" => (1..=LIMIT).contains(&bytes) && (o.r#match == "*" || etag(&o.r#match))
                && hex(&o.request, 32) && hex(&o.digest, 64),
            _ => false,
        }
}
fn host(origin: &str) -> Option<&str> {
    let name = origin.strip_prefix("https://")?;
    let url = reqwest::Url::parse(origin).ok()?;
    let tld = name.rsplit_once('.')?.1;
    (name.len() <= 192 && url.domain()? == name && tld.len() >= 2
        && tld.bytes().all(|b| b.is_ascii_lowercase())
        && !matches!(tld, "localhost" | "local" | "internal" | "home" | "lan" | "arpa" | "onion" | "invalid")
        && name.split('.').all(|s| (1..=63).contains(&s.len()) && !s.starts_with('-') && !s.ends_with('-')
            && s.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-'))).then_some(name)
}
fn public(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(ip) => !matches!(ip.octets(),
            [0 | 10 | 127 | 224..=255, ..] | [100, 64..=127, ..] | [169, 254, ..] |
            [172, 16..=31, ..] | [192, 0, 0 | 2, _] | [192, 88, 99, _] | [192, 168, ..] |
            [198, 18 | 19, ..] | [198, 51, 100, _] | [203, 0, 113, _]),
        IpAddr::V6(ip) => matches!(ip.segments()[0], 0x2000..=0x3fff) &&
            !matches!(ip.segments(), [0x2001, 0..=0x1ff | 0xdb8, ..] | [0x2002 | 0x3fff, ..]),
    }
}
fn hash(bytes: &[u8]) -> String {
    Sha256::digest(bytes).iter().map(|b| format!("{b:02x}")).collect()
}
fn signed_host(c: &Value, o: &Object) -> Option<String> {
    let row = c["records"].as_array()?.iter().find(|r| r["id"] == o.id)?;
    // The free catalog only approves offline reports. No directory receipt grants object transport.
    if row["current"].get("receipt").is_some() || o.id.starts_with("io.github.gitalexcampos.plugins.") {
        return None;
    }
    let owner = c["publishers"].as_array()?.iter().find(|p| p["id"] == row["publisher"])?;
    if c["token"] != o.token || c["safe"] != false || row["enabled"] != true || owner["revoked"] != false
        || row["current"]["identity"] != o.identity || row["hidden"].as_array()?.iter().any(|id| id == &o.action) {
        return None;
    }
    // Preserve the exact signed representation including key order.
    let package: Package = serde_json::from_str(row["current"]["raw"].as_str()?).ok()?;
    let signed = format!("ofplugin/1\n{}", package.manifest.get());
    let key = STANDARD.decode(package.public_key).ok()?;
    if package.format != "ofplugin/1" || key.len() != 91
        || hash(&key) != owner["fingerprint"].as_str()?
        || hash(signed.as_bytes()) != o.identity { return None; }
    UnparsedPublicKey::new(&ECDSA_P256_SHA256_FIXED, &key[26..])
        .verify(signed.as_bytes(), &STANDARD.decode(package.signature).ok()?).ok()?;
    let m: Value = serde_json::from_str(package.manifest.get()).ok()?;
    let a = m["actions"].as_array()?.iter().find(|a| a["id"] == o.action)?;
    let opening = o.method == "GET";
    let scope = if opening { "project.open" } else { "project.read" };
    let scopes = a["scopes"].as_array()?;
    if m["id"] != o.id || m["publisher"] != row["publisher"] || !m["editions"].as_array()?.iter().any(|e| e == "desktop")
        || a["connector"]["purpose"] != if opening { "open" } else { "save" }
        || a["connector"].get("client").is_some() || a["origins"].as_array()?.len() != 1
        || scopes.len() != 3 || ![scope, "network.https", "storage.private"].iter().all(|s| scopes.iter().any(|v| v == *s)) {
        return None;
    }
    host(a["origins"][0].as_str()?).map(str::to_owned)
}
async fn authorize(root: PathBuf, o: Object) -> Result<String, ()> {
    tauri::async_runtime::spawn_blocking(move || {
        let catalog = super::plugin_catalog::read(&root).ok()??;
        signed_host(&catalog, &o)
    }).await.map_err(|_| ())?.ok_or(())
}
fn object_url(name: &str, account: &str, folder: &str, object: &str) -> Result<reqwest::Url, ()> {
    let origin = format!("https://{name}");
    if host(&origin) != Some(name) || ![account, folder, object].into_iter().all(segment) {
        return Err(());
    }
    let mut url = reqwest::Url::parse(&origin).map_err(|_| ())?;
    let filename = format!("{object}.ofcam");
    url.path_segments_mut().map_err(|_| ())?
        .extend(["v1", account, folder, filename.as_str()]);
    if url.scheme() != "https" || url.domain() != Some(name) || url.port_or_known_default() != Some(443) {
        return Err(());
    }
    Ok(url)
}
async fn transfer(root: PathBuf, o: Object, body: Vec<u8>) -> Result<Vec<u8>, ()> {
    let name = authorize(root.clone(), o.clone()).await?;
    let addresses: Vec<_> = tokio::net::lookup_host((name.as_str(), 443)).await.map_err(|_| ())?.take(33).collect();
    if addresses.is_empty() || addresses.len() > 32 || !addresses.iter().all(|addr| public(addr.ip())) { return Err(()); }
    if rustls::crypto::CryptoProvider::get_default().is_none() {
        // Use the same locked provider as tauri-plugin-updater.
        #[allow(deprecated)]
        let _ = rustls::crypto::ring::default_provider().install_default();
    }
    let client = reqwest::Client::builder().https_only(true).no_proxy()
        .redirect(reqwest::redirect::Policy::none()).retry(reqwest::retry::never())
        .timeout(WAIT).resolve_to_addrs(&name, &addresses).build().map_err(|_| ())?;
    let url = object_url(&name, &o.account, &o.folder, &o.name)?;
    let mut req = client.request(o.method.parse().map_err(|_| ())?, url)
        .header("x-account", &o.account).header("cache-control", "no-store").header("accept-encoding", "identity");
    if o.method == "PUT" {
        req = req.header(if o.r#match == "*" { "if-none-match" } else { "if-match" }, &o.r#match)
            .header("x-content-sha256", &o.digest).header("x-request-id", &o.request)
            .header("content-type", "application/octet-stream").body(body);
    }
    if authorize(root, o.clone()).await? != name { return Err(()); }
    let mut response = req.send().await.map_err(|_| ())?;
    let status = response.status().as_u16();
    if !matches!(status, 200 | 201 | 404 | 409 | 412) || response.headers().contains_key("location")
        || response.headers().contains_key("content-encoding") || response.content_length().is_some_and(|n| n > LIMIT as u64) {
        return Err(());
    }
    let header = |key: &str| {
        let mut values = response.headers().get_all(key).iter();
        let value = match values.next() { Some(v) => v.to_str().map_err(|_| ())?, None => "" };
        if values.next().is_some() || value.len() > 128 { Err(()) } else { Ok(value.to_owned()) }
    };
    let mut data = serde_json::to_vec(&json!({"status":status, "account":header("x-account")?,
        "etag":header("etag")?, "digest":header("x-content-sha256")?, "request":header("x-request-id")?})).map_err(|_| ())?;
    data.push(b'\n');
    if o.method == "GET" && status == 200 {
        let max = data.len() + LIMIT;
        while let Some(chunk) = response.chunk().await.map_err(|_| ())? {
            if chunk.len() > max - data.len() { return Err(()); }
            data.extend_from_slice(&chunk);
        }
    }
    Ok(data)
}

#[tauri::command]
pub async fn plugin_object(app: tauri::AppHandle, request: Request<'_>) -> Result<Response, String> {
    let denied = "denied";
    if !request.headers().contains_key("tauri-callback") { return Err(denied.into()); }
    let wire = request.headers().get("x-ofcam-object").ok_or(denied)?.to_str().map_err(|_| denied)?;
    if wire.len() > 1536 { return Err(denied.into()); }
    let o: Object = serde_json::from_str(wire).map_err(|_| denied)?;
    let InvokeBody::Raw(body) = request.body() else { return Err(denied.into()); };
    let attempt = request.headers().get("x-ofcam-attempt").ok_or(denied)?.to_str().map_err(|_| denied)?;
    if !valid(&o, body.len()) || !hex(attempt, 32) { return Err(denied.into()); }
    let (handle, registration) = AbortHandle::new_pair();
    {
        let mut active = ACTIVE.lock().map_err(|_| denied)?;
        if active.is_some() || !spend(attempt) { return Err(denied.into()); }
        *active = Some((attempt.to_owned(), handle));
    }
    let _guard = Guard;
    let root = app.path().app_data_dir().map_err(|_| denied)?;
    let task = Abortable::new(transfer(root, o, body.clone()), registration);
    tokio::time::timeout(WAIT, task).await.map_err(|_| denied)?
        .map_err(|_| denied)?.map(Response::new).map_err(|_| denied.into())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_approved_https_origin_and_object_segments_are_used() {
        let url = object_url("objects.example.com", "demo", "copies", "a").unwrap();
        assert_eq!(url.as_str(), "https://objects.example.com/v1/demo/copies/a.ofcam");
        assert!(object_url("objects.example.com:80", "demo", "copies", "a").is_err());
        assert!(object_url("objects.example.com", "../x", "copies", "a").is_err());
        assert!(object_url("objects.example.com", "demo", "copies", "a?b").is_err());
    }

    #[test]
    fn verify_the_installed_signed_purpose_on_each_request() {
        use ring::{rand::SystemRandom, signature::{EcdsaKeyPair, KeyPair, ECDSA_P256_SHA256_FIXED_SIGNING}};
        let rng = SystemRandom::new();
        let alg = &ECDSA_P256_SHA256_FIXED_SIGNING;
        let bytes = EcdsaKeyPair::generate_pkcs8(alg, &rng).unwrap();
        let key = EcdsaKeyPair::from_pkcs8(alg, bytes.as_ref(), &rng).unwrap();
        let mut public = STANDARD.decode("MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgA=").unwrap();
        public.extend_from_slice(key.public_key().as_ref());
        let manifest = json!({"editions":["desktop"],"publisher":"org.example","id":"org.example.plain",
            "actions":[{"id":"save","connector":{"purpose":"save"},"origins":["https://plain.test"],
                "scopes":["project.read","network.https","storage.private"]}]});
        let signed = format!("ofplugin/1\n{manifest}");
        let identity = hash(signed.as_bytes());
        let raw = json!({"format":"ofplugin/1","manifest":manifest,"files":[],"publicKey":STANDARD.encode(&public),
            "signature":STANDARD.encode(key.sign(&rng,signed.as_bytes()).unwrap())}).to_string();
        let mut o = Object { token:"a".repeat(32), id:"org.example.plain".into(), action:"save".into(),
            identity, method:"HEAD".into(), account:"demo".into(), folder:"copies".into(),
            name:"a".into(), r#match:String::new(), digest:String::new(), request:String::new() };
        let mut c = json!({"safe":false,"token":o.token,"publishers":[{"id":"org.example","revoked":false,"fingerprint":hash(&public)}],
            "records":[{"id":o.id,"publisher":"org.example","enabled":true,"hidden":[],"current":{"raw":raw,"identity":o.identity}}]});
        assert_eq!(signed_host(&c,&o).as_deref(), Some("plain.test"));
        o.method = "GET".into();
        assert!(signed_host(&c,&o).is_none());
        o.method = "HEAD".into();
        c["publishers"][0]["revoked"] = json!(true);
        assert!(signed_host(&c,&o).is_none());
        c["publishers"][0]["revoked"] = json!(false);
        c["records"][0]["current"]["raw"] = json!(raw.replace("plain.test","other.test"));
        assert!(signed_host(&c,&o).is_none());
        o.identity = hash(signed.replace("plain.test","other.test").as_bytes());
        c["records"][0]["current"]["identity"] = json!(o.identity);
        assert!(signed_host(&c,&o).is_none());
    }
    #[test]
    fn reject_non_public_or_ambiguous_routes() {
        for addr in ["::", "::1", "::ffff:127.0.0.1", "2002::1", "2001:db8::1", "fe80::1", "fc00::1",
            "10.1.2.3", "127.0.0.1", "0.0.0.0", "169.254.169.254", "100.64.1.1", "192.168.0.1", "172.16.2.2", "224.0.0.1"] {
            assert!(!public(addr.parse().unwrap()), "{addr}");
        }
        for origin in ["http://service.test", "https://127.1", "https://localhost", "https://a.local",
            "https://a.test:443", "https://x@a.test", "https://a.test.", "https://a.test/path"] {
            assert!(host(origin).is_none(), "{origin}");
        }
        assert_eq!(host("https://a.test"), Some("a.test"));
        assert!(public("2606:4700:4700::1111".parse().unwrap()));
        assert!(public("1.1.1.1".parse().unwrap()));
    }
    #[test]
    fn conditional_objects_only() {
        let mut o = Object { token:"a".repeat(32), id:"org.example.plain".into(), action:"save".into(),
            identity:"b".repeat(64), method:"PUT".into(), account:"demo".into(), folder:"copies".into(),
            name:"a".into(), r#match:"*".into(), digest:"c".repeat(64), request:"d".repeat(32) };
        assert!(valid(&o, LIMIT));
        assert!(!valid(&o, LIMIT+1));
        for value in ["", "..", "x/y", "a\r\nx", "?key", "x%20"] {
            o.folder = value.into();
            assert!(!valid(&o, 100));
        }
        o.folder = "copies".into();
        o.r#match = "weak".into();
        assert!(!valid(&o, 100));
        o.method = "GET".into();
        assert!(!valid(&o, 0));
    }
}
