//! One in-flight selection per host. A stale callback cannot consume a newer
//! request and the old document stays live until the whole read succeeds.
use super::*;
use crate::{
    imports::{self, Imported},
    portable::Revision,
};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Intent {
    Project,
    ReplaceModel { confirmed: bool },
}

#[derive(Default)]
pub struct Intake {
    serial: u32,
    pending: Option<(Revision, String, usize, Intent)>,
}
impl Intake {
    pub fn begin(&mut self, at: Revision, intent: Intent, name: &str, size: u64) -> Result<u32> {
        if self.pending.is_some() {
            return Err(Error::Busy);
        }
        check(
            !name.contains(['/', '\\', ':'])
                && !name.chars().any(|c| c < ' ')
                && name.encode_utf16().count() <= 255,
        )?;
        let limit = match intent {
            Intent::Project => {
                check(name.rsplit_once('.').is_some_and(|(stem, ext)| {
                    !stem.trim().is_empty() && ext.eq_ignore_ascii_case("ofcam")
                }))?;
                MAX_BYTES
            }
            Intent::ReplaceModel { confirmed: false } => return Err(Error::Cancelled),
            Intent::ReplaceModel { confirmed: true } => {
                imports::input_limit(name).map_err(|_| Error::Invalid)?
            }
        };
        if size == 0 || size > limit as u64 {
            return Err(Error::Size);
        }
        self.serial = self.serial.checked_add(1).ok_or(Error::Stale)?;
        self.pending = Some((at, name.into(), size as usize, intent));
        Ok(self.serial)
    }
    pub fn cancel(&mut self, ticket: u32) -> bool {
        ticket == self.serial && self.pending.take().is_some()
    }
    fn take(&mut self, ticket: u32, now: Revision, bytes: &[u8], intent: Intent) -> Result<String> {
        if ticket != self.serial {
            return Err(Error::Stale);
        }
        let (at, name, size, kind) = self.pending.take().ok_or(Error::Stale)?;
        if at != now || kind != intent {
            return Err(Error::Stale);
        }
        if bytes.len() != size {
            return Err(Error::Size);
        }
        Ok(name)
    }
    pub fn project(&mut self, ticket: u32, now: Revision, bytes: &[u8]) -> Result<Document> {
        self.take(ticket, now, bytes, Intent::Project)?;
        Document::read(bytes, false)
    }
    pub fn model(
        &mut self,
        ticket: u32,
        now: Revision,
        bytes: &[u8],
        unit: &str,
        thickness: f64,
        occt: Option<&Value>,
    ) -> Result<Imported> {
        let name = self.take(ticket, now, bytes, Intent::ReplaceModel { confirmed: true })?;
        imports::import_model(&name, bytes, unit, thickness, occt).map_err(|_| Error::Geometry)
    }
}
