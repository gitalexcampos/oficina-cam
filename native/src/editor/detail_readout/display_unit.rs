//! Unit formatting for the published XYZ simulation readout.
//! Positions and removed material stay canonical at the caller.

use super::{fixed, DetailReadout};
use crate::length::format_length;

// 25.4 ** 3 in units.js. format_length(..., "mm") formats an already
// converted quantity using the same precision rule as formatMeasure.
const CUBIC_MM_PER_CUBIC_INCH: f64 = 16_387.064;

#[derive(Clone, Copy, Default, PartialEq, Eq, Debug)]
pub enum DisplayUnit {
    #[default]
    Mm,
    In,
}

impl DisplayUnit {
    pub fn suffix(self) -> &'static str {
        match self {
            Self::Mm => "mm",
            Self::In => "in",
        }
    }

    /// Like displayLength in unit-display.js, only mm uses fixed places.
    pub fn length(self, mm: f64, places: usize) -> String {
        match self {
            Self::Mm => metric_fixed(mm, places),
            Self::In => format_length(mm, self.suffix()),
        }
    }

    /// Apply to a newly published metric readout. Rebuild that readout when
    /// switching back to mm, so no display text feeds the canonical values.
    pub fn apply(self, readout: &mut DetailReadout, xyz: [f64; 3], removed: f64) {
        if self == Self::Mm
            || !xyz.into_iter().all(f64::is_finite)
            || !removed.is_finite()
            || removed < 0.
        {
            return;
        }

        let [x, y, z] = xyz.map(|value| self.length(value, 2));
        readout.position = format!("X {x}   Y {y}   Z {z}");

        // The alert has no source coordinates in unit-display.js, unlike
        // sim-position and sim-volume. Convert its original two-place text.
        if !readout.volume.ends_with(" in³") {
            if let Some(hit) = imperial_hit(&readout.alert_hit) {
                readout.alert_hit = hit;
            }
        }

        if let Some((label, _)) = readout
            .volume
            .split_once(" ~ ")
            .or_else(|| readout.volume.split_once(" ≈ "))
        {
            let value = format_length(removed / CUBIC_MM_PER_CUBIC_INCH, "mm");
            readout.volume = format!("{label} ≈ {value} in³");
        }
    }
}

fn imperial_hit(metric: &str) -> Option<String> {
    let (description, position) = metric.rsplit_once(" · ")?;
    let mut coords = position.split_ascii_whitespace();
    let [Some(x), Some(y), Some(z)] =
        ['X', 'Y', 'Z'].map(|axis| coords.next()?.strip_prefix(axis)?.parse::<f64>().ok())
    else {
        return None;
    };
    if coords.next().is_some() || ![x, y, z].into_iter().all(f64::is_finite) {
        return None;
    }
    let [x, y, z] = [x, y, z].map(|mm| format_length(mm, "in"));
    Some(format!("{description} · X{x} Y{y} Z{z}"))
}

fn metric_fixed(value: f64, places: usize) -> String {
    assert!(places <= 100, "invalid Number.toFixed precision");
    if value.is_nan() {
        return "NaN".into();
    }
    if value.is_infinite() {
        return if value < 0. { "-Infinity" } else { "Infinity" }.into();
    }
    if value.abs() >= 1e21 {
        return format_length(value, "mm");
    }
    if places <= 17 {
        let mut text = fixed(value, places);
        if places == 0 {
            text.truncate(text.len() - 2);
        }
        return text;
    }

    // Use the decimal formatter at precisions whose scaled result can exceed
    // fixed's u128. Rust picks the even digit for ties. If that digit lies
    // below the exact midpoint, JavaScript picks the next digit instead.
    let magnitude = value.abs();
    let mut text = format!("{magnitude:.places$}");
    let bits = magnitude.to_bits();
    let exponent = (bits >> 52) as i32;
    let fraction = bits & ((1 << 52) - 1);
    let significand = fraction | (u64::from(exponent != 0) << 52);
    let zeros = significand.trailing_zeros();
    if exponent.max(1) - 1075 + places as i32 + zeros as i32 == -1
        && (significand >> zeros) & 3 == 1
    {
        // Powers of five are 1 mod 4, so the odd significand selects
        // which side is even. Moving an even digit up never carries.
        let last = text.pop().unwrap();
        text.push(char::from(last as u8 + 1));
    }
    if value < 0. {
        text.insert(0, '-');
    }
    text
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::editor::detail_readout::{frame_readout, ReadoutState};
    use crate::length::parse_length;

    const XYZ: [f64; 3] = [69.42343671003458, 3., -12.252234367100346];
    const REMOVED: f64 = 151.88275602121587;

    fn stopped() -> DetailReadout {
        let mut value = frame_readout(
            ReadoutState::ShankPause,
            7.489671661366022,
            288.29518944158207,
            XYZ,
            REMOVED,
            false,
            false,
        )
        .unwrap();
        value.set_whole_volume(REMOVED).unwrap();
        value
    }

    #[test]
    fn converts_live_pose_and_volume_but_uses_the_rounded_alert_text() {
        let original = stopped();
        let mut value = stopped();
        DisplayUnit::In.apply(&mut value, XYZ, REMOVED);
        assert_eq!(value.position, "X 2.733206   Y 0.11811   Z -0.482371");
        assert_eq!(value.volume, "Removido ≈ 0.0092685 in³");
        assert_eq!(
            value.alert_hit,
            "Haste / Material restante · X2.733071 Y0.11811 Z-0.482283"
        );
        assert_eq!(value.contact, original.contact);
        assert_eq!(value.state, original.state);
        assert_eq!(value.progress, original.progress);
        assert_eq!(value.time, original.time);
        assert_eq!(value.play, original.play);
        assert_eq!(value.collision, original.collision);
        DisplayUnit::In.apply(&mut value, XYZ, REMOVED);
        assert_eq!(
            value.alert_hit,
            "Haste / Material restante · X2.733071 Y0.11811 Z-0.482283"
        );

        // Unit selection never changes the material or cursor used to publish
        // the next metric frame.
        let mut restored = stopped();
        DisplayUnit::Mm.apply(&mut restored, XYZ, REMOVED);
        assert_eq!(restored, original);
    }

    #[test]
    fn applies_to_a_new_small_move_without_inventing_coordinates_for_a_near_alert() {
        let xyz = [25.4, 0.000001, -0.000001];
        let removed = 0.000001;
        let mut value =
            frame_readout(ReadoutState::Entry, 4., 288., xyz, removed, true, true).unwrap();
        DisplayUnit::In.apply(&mut value, xyz, removed);
        assert_eq!(value.position, "X 1   Y 3.937e-8   Z -3.937e-8");
        assert_eq!(value.volume, "Removido na região ≈ 6.102e-11 in³");
        assert_eq!(value.alert_hit, "Haste / Material restante");
    }

    #[test]
    fn rounds_like_the_legacy_display_for_units_small_values_and_ties() {
        let (mm, inch) = (DisplayUnit::default(), DisplayUnit::In);
        assert_eq!((mm.suffix(), inch.suffix()), ("mm", "in"));
        assert_eq!(mm.length(0.25, 3), "0.250");
        assert_eq!(inch.length(0.25, 3), "0.0098425");
        assert_eq!(inch.length(0.000001, 3), "3.937e-8");
        assert_eq!(inch.length(f64::MIN_POSITIVE, 3), "0");
        assert_eq!(inch.length(f64::NAN, 3), "");
        assert_eq!(mm.length(f64::INFINITY, 3), "Infinity");
        assert_eq!(mm.length(-0.0004, 3), "-0.000");
        assert_eq!(mm.length(-0.0625, 3), "-0.063");
        assert_eq!(mm.length(2_f64.powi(-19), 18), "0.000001907348632813");
        assert_eq!(mm.length(1.5, 0), "2");
        assert_eq!(mm.length(1e21, 3), "1e+21");
        for canonical in [25.4, 50.8, -12.7] {
            let back = parse_length(&inch.length(canonical, 3), "in");
            assert_eq!(back, canonical);
        }
    }
}
