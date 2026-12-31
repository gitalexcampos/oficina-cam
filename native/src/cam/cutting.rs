//! src/tools/feed-per-tooth.js and the face-only branch of src/app/app.js:479-485.
//! Use canonical control values (mm, mm/min, mm/tooth, m/min). Keep the raw editing
//! buffer separate, just as unit-fields.js separates display text from .value.

#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct CuttingFields {
    pub feed: String,
    pub rpm: String,
    pub flutes: String,
    pub tooth: String,
    pub diameter: String,
    pub vc: String,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum CuttingEdit {
    Refresh,
    Feed,
    Rpm,
    Flutes,
    Tooth,
    Diameter,
    Vc,
}

fn read(field: &str) -> f64 {
    let value =
        field.trim_matches(|c: char| c == '\u{feff}' || (c.is_whitespace() && c != '\u{85}'));
    value.parse().unwrap_or(f64::NAN)
}

fn positive(value: f64) -> bool {
    value.is_finite() && value > 0.0
}

// String(Number(value.toPrecision(12))). Only used for positive, finite outputs.
// A binary64 has at most 767 significant decimal digits. Keep the 13th exact
// digit to break ties upwards as JS does, including exact integer halfway cases.
fn precision12(value: f64) -> String {
    let exact = format!("{value:.767e}");
    let (mantissa, exponent) = exact.split_once('e').unwrap();
    let mut digits = mantissa.bytes().filter(u8::is_ascii_digit);
    let mut integer = 0_u64;
    for digit in digits.by_ref().take(12) {
        integer = integer * 10 + u64::from(digit - b'0');
    }
    if digits.next().unwrap() >= b'5' {
        integer += 1;
    }
    let scale = exponent.parse::<i32>().unwrap() - 11;
    let n: f64 = format!("{integer}e{scale}").parse().unwrap();
    if n.is_infinite() {
        return "Infinity".into();
    }
    if n >= 1e21 {
        return format!("{n:e}").replace('e', "e+");
    }
    if n < 1e-6 {
        return format!("{n:e}");
    }
    n.to_string()
}

fn write(target: &mut String, value: f64) -> bool {
    if positive(value) {
        *target = precision12(value);
        true
    } else {
        target.clear();
        false
    }
}

// In facing the chip load is editable. Loading a tool or editing feed derives
// chip load. Editing RPM, flutes or chip load derives feed in that order of operations.
fn sync_feed_per_tooth(fields: &mut CuttingFields, edit: CuttingEdit) -> bool {
    let speed = read(&fields.rpm);
    let edges = read(&fields.flutes);
    let basis = positive(speed) && edges.fract() == 0.0 && (1.0..=12.0).contains(&edges);
    let derive = matches!(edit, CuttingEdit::Refresh | CuttingEdit::Feed);
    let source = read(if derive { &fields.feed } else { &fields.tooth });
    let value = if !basis || !positive(source) {
        f64::NAN
    } else if derive {
        source / (speed * edges)
    } else {
        source * speed * edges
    };
    if derive {
        write(&mut fields.tooth, value)
    } else {
        write(&mut fields.feed, value)
    }
}

/// Update dependent fields in place. The return value describes synchronization
/// only. It does not authorize the operation or override machining checks.
pub fn sync_cutting_parameters(fields: &mut CuttingFields, edit: CuttingEdit) -> bool {
    let diameter = read(&fields.diameter);
    if edit == CuttingEdit::Vc {
        let speed = read(&fields.vc);
        let rotation = if positive(diameter) && positive(speed) {
            speed * 1000.0 / (std::f64::consts::PI * diameter)
        } else {
            f64::NAN
        };
        // Re-read the rounded RPM even when blank. A failure must also clear feed.
        let valid_rotation = write(&mut fields.rpm, rotation);
        let valid_feed = sync_feed_per_tooth(fields, CuttingEdit::Rpm);
        return valid_rotation && valid_feed;
    }
    let valid_feed = edit == CuttingEdit::Diameter || sync_feed_per_tooth(fields, edit);
    let rotation = read(&fields.rpm);
    let speed = if positive(diameter) && positive(rotation) {
        std::f64::consts::PI * diameter * rotation / 1000.0
    } else {
        f64::NAN
    };
    write(&mut fields.vc, speed) && valid_feed
}

/// Entry point for the facing editor. The caller supplies an existing tool kind
/// from the face descriptor. Tool compatibility is checked separately.
pub fn sync_facing(fields: &mut CuttingFields, changed: CuttingEdit, tool: &str) -> bool {
    let refresh = matches!(tool, "bull" | "tapered-flat" | "face-mill")
        && matches!(changed, CuttingEdit::Rpm | CuttingEdit::Flutes)
        && fields.tooth.is_empty();
    let edit = if refresh {
        CuttingEdit::Refresh
    } else {
        changed
    };
    sync_cutting_parameters(fields, edit)
}
