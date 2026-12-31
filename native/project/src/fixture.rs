//! Harness boundary. Only the published digest of the *input* is pinned.
//! No saved project, expected output or output hash is linked into this crate.
use super::{Error, Example};
use serde_json::Value;
use sha2::{Digest, Sha256};

// The exact pre-edit Faceamento draft, before typing or calculating.
const INPUT_SHA256: &str = "8019e9e329b7cd9b9e2f812f5446b579f692a78296b86984c749b10a4e469c08";

pub(super) fn parse_v2(bytes: &[u8]) -> Result<Value, Error> {
    // Original PROJECT_MAX_BYTES. The host identity check further restricts admission.
    if bytes.len() > 64 * 1024 * 1024 {
        return Err(Error::OutsideFixture);
    }
    let doc: Value = serde_json::from_slice(bytes).map_err(|_| Error::InvalidDocument)?;
    if doc["format"] != "oficina-cam-project" || doc["version"] != 2 {
        return Err(Error::WrongVersion);
    }
    Ok(doc)
}

impl Example {
    pub fn from_before(input: &[u8]) -> Result<Self, Error> {
        let doc = parse_v2(input)?;
        if format!("{:x}", Sha256::digest(input)) != INPUT_SHA256 {
            return Err(Error::OutsideFixture);
        }
        if super::encode(&doc)? != input {
            return Err(Error::InvalidDocument);
        }
        Ok(Self(doc))
    }
}
