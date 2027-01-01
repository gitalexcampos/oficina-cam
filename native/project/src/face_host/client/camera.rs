//! Only the six view coordinates are variable here. All other fields still
//! have to survive Example::reopen and the client's saved-face gate.
use crate::{encode, fixture::parse_v2, Error, Example, PendingRecalculation};
use oficina_parity::editor::{gestures::Projection, view_preset::Camera};
use serde_json::Value;
use std::f64::consts::{FRAC_PI_2, PI};

const KEYS: [&str; 6] = ["yaw", "pitch", "roll", "zoom", "panX", "panY"];

// projectNumber and projectView in src/projects/project.js.
pub(super) fn validate(value: Camera) -> Result<(), Error> {
    let [yaw, pitch, roll] = value.angles;
    let Projection { zoom, pan_x, pan_y } = value.projection;
    if [yaw, pan_x, pan_y]
        .into_iter()
        .all(|n| n.abs() <= 100_000_000.)
        && pitch.abs() <= FRAC_PI_2
        && roll.abs() <= PI
        && (0.25..=20.).contains(&zoom)
    {
        Ok(())
    } else {
        Err(Error::InconsistentCopy)
    }
}

pub(super) fn read(doc: &Value) -> Result<Camera, Error> {
    let [yaw, pitch, roll, zoom, pan_x, pan_y] =
        KEYS.map(|key| doc["view"][key].as_f64().ok_or(Error::InconsistentCopy));
    let value = Camera {
        angles: [yaw?, pitch?, roll?],
        projection: Projection {
            zoom: zoom?,
            pan_x: pan_x?,
            pan_y: pan_y?,
        },
    };
    validate(value)?;
    Ok(value)
}

pub(super) fn write(doc: &mut Value, value: Camera) {
    let [yaw, pitch, roll] = value.angles;
    let Projection { zoom, pan_x, pan_y } = value.projection;
    for (key, n) in KEYS.into_iter().zip([yaw, pitch, roll, zoom, pan_x, pan_y]) {
        // Match the sealed fixture's integer spelling, including zero.
        doc["view"][key] = if n.fract() == 0. {
            Value::from(n as i64)
        } else {
            Value::from(n)
        };
    }
}

pub(super) fn reopen(
    source: &Example,
    bytes: &[u8],
) -> Result<(PendingRecalculation, Camera), Error> {
    let mut doc = parse_v2(bytes)?;
    let value = read(&doc)?;
    for key in KEYS {
        doc["view"][key] = source.0["view"][key].clone();
    }
    let mut admitted = source.reopen(&encode(&doc)?)?;
    write(&mut admitted.0, value);
    // Reparse alone would discard duplicate keys and normalize forged bytes.
    if encode(&admitted.0)? != bytes {
        return Err(Error::InconsistentCopy);
    }
    Ok((admitted, value))
}
