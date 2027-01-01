//! First explicit save in the portable pt-BR client without a linked file.
//! The host owns the prompt, download request and origin-local recovery store.
//! Do not interpret "download requested" as proof of a completed file write.
use super::{Confirmed, Error};

const DEFAULT_NAME: &str = "Projeto CAM";
// ECMAScript TrimString includes BOM and excludes U+0085.
fn trim(s: &str) -> &str {
    s.trim_matches(|c: char| (c.is_whitespace() && c != '\u{85}') || c == '\u{feff}')
}

/// src/projects/project-persistence.js, projectSuggestedFilename.
/// UTF-16 preserves the JS slice boundary even when it bisects a surrogate pair.
/// For admitted document titles (<=120 units), that cannot occur.
pub fn suggested_filename(name: &str) -> Vec<u16> {
    let title = trim(name);
    let suffix = ".ofcam";
    let cut = title.len().saturating_sub(suffix.len());
    let stem = if title
        .get(cut..)
        .is_some_and(|s| s.eq_ignore_ascii_case(suffix))
    {
        &title[..cut]
    } else {
        title
    };
    let stem: String = stem
        .chars()
        .map(|c| match c {
            '\\' | '/' | ':' | '*' | '?' | '"' | '<' | '>' | '|' | '\0'..='\u{1f}' => '-',
            c => c,
        })
        .collect();
    let stem = stem.trim_end_matches(['.', ' ']);
    let name = if stem.is_empty() { DEFAULT_NAME } else { stem };
    name.encode_utf16()
        .take(154)
        .chain(suffix.encode_utf16())
        .collect()
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Revision {
    pub session: u64,
    pub version: u64,
}

#[derive(Debug, PartialEq, Eq)]
pub enum Refusal<E> {
    ChangedSession,
    Download(E),
    Recovery(E),
}

/// Prepared from a committed project only. A caller may drop it without
/// dispatch. Editor state is not mutated by preparation or rejection.
pub struct Prepared {
    title: String,
    filename: String,
    bytes: Vec<u8>,
    at: Revision,
}

/// Issued only after the browser accepted the download request.
/// The snapshot for recovery is the same byte sequence as for download.
pub struct Requested(Prepared);

#[derive(Debug, PartialEq, Eq)]
pub struct Recovered {
    pub title: String,
    pub filename: String,
    pub dirty: bool,
}

impl Confirmed {
    pub fn prompt_default(&self) -> &str {
        let old = trim(self.0["name"].as_str().unwrap_or_default());
        if old.is_empty() {
            DEFAULT_NAME
        } else {
            old
        }
    }

    pub fn prepare_copy(
        &self,
        at: Revision,
        entered: Option<&str>,
    ) -> Result<Option<Prepared>, Error> {
        let Some(name) = entered.map(trim) else {
            return Ok(None);
        };
        let title = if name.is_empty() {
            self.prompt_default()
        } else {
            name
        };
        let bytes = self.named_copy(title)?;
        let filename =
            String::from_utf16(&suggested_filename(title)).map_err(|_| Error::InvalidName)?;
        Ok(Some(Prepared {
            title: title.into(),
            filename,
            bytes,
            at,
        }))
    }
}

impl Prepared {
    pub fn document(
        doc: &crate::document::Document,
        at: Revision,
        entered: Option<&str>,
    ) -> Result<Option<Self>, Error> {
        let Some(title) = entered.map(trim) else {
            return Ok(None);
        };
        let title = if title.is_empty() { doc.title() } else { title };
        let bytes = if title == doc.title() {
            doc.bytes().to_owned()
        } else {
            doc.renamed(title)
                .map_err(|_| Error::InvalidDocument)?
                .bytes()
                .to_owned()
        };
        let filename =
            String::from_utf16(&suggested_filename(title)).map_err(|_| Error::InvalidName)?;
        Ok(Some(Self {
            title: title.into(),
            filename,
            bytes,
            at,
        }))
    }
    pub fn request<E>(
        self,
        session: u64,
        download: impl FnOnce(&str, &[u8]) -> Result<(), E>,
    ) -> Result<Requested, Refusal<E>> {
        if session != self.at.session {
            return Err(Refusal::ChangedSession);
        }
        download(&self.filename, &self.bytes).map_err(Refusal::Download)?;
        Ok(Requested(self))
    }
}

impl Requested {
    /// The caller must check the session again immediately before it writes
    /// in its serialized recovery queue. No browser storage in this module.
    pub fn recovery_record(&self, session: u64) -> Option<(&str, &[u8])> {
        (self.0.at.session == session).then_some((&self.0.filename, &self.0.bytes))
    }

    pub fn finish<E>(
        self,
        current: Revision,
        stored: Result<(), E>,
    ) -> Result<Recovered, Refusal<E>> {
        if current.session != self.0.at.session {
            return Err(Refusal::ChangedSession);
        }
        stored.map_err(Refusal::Recovery)?;
        Ok(Recovered {
            title: self.0.title,
            filename: self.0.filename,
            dirty: current.version != self.0.at.version,
        })
    }
}
