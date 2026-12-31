// No caller-supplied URL, headers, redirects, filesystem paths or credentials.
use std::time::Duration;

fn destination(revision: &str, file: &str, preview: bool) -> Option<(String, usize)> {
    let index = revision == "main" && file == "index.json";
    let (path, max) = if index {
        ("catalog/index.json".to_owned(), 1024 * 1024)
    } else {
        let version = file.strip_prefix("Oficina-Setup-Sheet-")?.strip_suffix(".ofplugin")?;
        let parts: Vec<_> = version.split('.').collect();
        if parts.len() != 3 || parts.iter().any(|part| part.is_empty() || part.len() > 6
            || !part.bytes().all(|c| c.is_ascii_digit())) {
            return None;
        }
        if !(preview && revision == "preview")
            && (revision.len() != 40 || !revision.bytes().all(|c| c.is_ascii_hexdigit())) {
            return None;
        }
        (format!("official/setup-sheet/{file}"), 3 * 1024 * 1024)
    };
    let host = if preview {
        "http://127.0.0.1:19109".to_owned()
    } else {
        format!("https://raw.githubusercontent.com/gitalexcampos/oficina-cam/{revision}")
    };
    Some((format!("{host}/plugins/{path}"), max))
}

fn community(repo: &str, revision: &str, file: &str, preview: bool) -> Option<(String, usize)> {
    let (owner, project) = repo.split_once('/')?;
    let valid = |value: &str, max: usize| {
        value.len() <= max && value.as_bytes().first().is_some_and(u8::is_ascii_alphanumeric)
            && !value.contains("..") && value.bytes().all(|b| b.is_ascii_alphanumeric() || b"._-".contains(&b))
    };
    if !valid(owner,39) || owner.contains(['.', '_']) || !valid(project,100)
        || repo.eq_ignore_ascii_case("gitalexcampos/oficina-cam")
        || revision.len()!=40 || !revision.bytes().all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
        || !valid(file.strip_suffix(".ofplugin")?,96) {
        return None;
    }
    let base = if preview { "http://127.0.0.1:19109/mirror" } else { "https://raw.githubusercontent.com" };
    Some((format!("{base}/{repo}/{revision}/plugins/{file}"), 3 * 1024 * 1024))
}

#[tauri::command]
pub async fn get_official_plugin(revision: String, file: String, repository: Option<String>) -> Result<tauri::ipc::Response, String> {
    let preview = cfg!(debug_assertions) && tauri::is_dev() == false
        && option_env!("OFICINA_CATALOG_PREVIEW") == Some("1");
    let (url, limit) = match repository {
        Some(repo) => community(&repo, &revision, &file, preview),
        None => destination(&revision, &file, preview),
    }.ok_or("catalog")?;
    if rustls::crypto::CryptoProvider::get_default().is_none() {
        #[allow(deprecated)]
        let _ = rustls::crypto::ring::default_provider().install_default();
    }
    let client = reqwest::Client::builder().no_proxy().https_only(!preview)
        .redirect(reqwest::redirect::Policy::none()).retry(reqwest::retry::never())
        .timeout(Duration::from_secs(15)).build().map_err(|_| "network")?;
    let mut response = client.get(url).header("cache-control", "no-store")
        .header("accept-encoding", "identity").send().await.map_err(|_| "network")?;
    if response.status().as_u16() != 200 || response.headers().contains_key("location")
        || response.headers().contains_key("content-encoding")
        || response.content_length().is_some_and(|n| n > limit as u64) {
        return Err("network".into());
    }
    let mut data = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(|_| "network")? {
        if data.len() + chunk.len() > limit {
            return Err("limit".into());
        }
        data.extend_from_slice(&chunk);
    }
    Ok(tauri::ipc::Response::new(data))
}

#[cfg(test)]
mod tests {
    use super::{community, destination};
    #[test]
    fn community_is_pinned_to_raw_github() {
        let rev = "c".repeat(40);
        assert!(community("author/repo", &rev, "a.ofplugin", false).unwrap().0.starts_with("https://raw.githubusercontent.com/"));
        for repo in ["user", "a/b/c", "x/../a", "me/other?", "x/@b", "gitalexcampos/oficina-cam"] {
            assert!(community(repo, &rev, "a.ofplugin", false).is_none());
        }
        assert!(community("a/b", "main", "a.ofplugin", false).is_none());
        assert!(community("a/b", &rev, "../a.ofplugin", false).is_none());
    }
    #[test]
    fn only_fixed_downloads() {
        assert!(destination("main", "index.json", false).unwrap().0.starts_with("https://raw.githubusercontent.com/"));
        let file = "Oficina-Setup-Sheet-1.0.1.ofplugin";
        assert!(destination("preview", file, true).unwrap().0.starts_with("http://127.0.0.1:19109/"));
        assert!(destination("preview", file, false).is_none());
        assert!(destination("main", file, false).is_none());
        let hash = "1".repeat(40);
        assert!(destination(&hash, file, false).is_some());
        for wrong in ["../index.json", "https://localhost", "Oficina-Setup-Sheet-1./.1.ofplugin", "index.json?"] {
            assert!(destination(&hash, wrong, false).is_none());
        }
    }
}
