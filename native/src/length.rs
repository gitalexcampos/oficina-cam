//! Length-only port of src/ui/units.js:19-58. Storage and calculations stay in millimetres.
//! Field validity, editing events and the current project unit belong to the caller.

const MM_PER_INCH: f64 = 25.4;

// ECMAScript WhiteSpace + LineTerminator. Rust also accepts U+0085 and omits U+FEFF.
pub(crate) fn space(c: char) -> bool {
    c == '\u{feff}' || (c != '\u{85}' && c.is_whitespace())
}

fn digits(text: &str) -> Option<f64> {
    if text.is_empty() || !text.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    text.parse().ok()
}

fn fraction(value: &str) -> Option<f64> {
    let (left, right) = value.split_once('/')?;
    let denominator = digits(right.trim_start_matches(space))?;
    if denominator == 0.0 {
        return None;
    }
    let sign = if left.starts_with('-') { -1.0 } else { 1.0 };
    let left = left.trim_end_matches(space);
    let left = left.strip_prefix(['-', '+']).unwrap_or(left);
    let separator = |c| space(c) || c == '-';
    if let Some(index) = left.find(separator) {
        let whole = digits(&left[..index])?;
        let numerator = digits(left[index..].trim_start_matches(separator))?;
        if numerator >= denominator {
            return None;
        }
        Some(sign * (whole + numerator / denominator))
    } else {
        Some(sign * (digits(left)? / denominator))
    }
}

// JS toFixed/toPrecision break ties away from zero, Rust formatting uses ties to even.
// At most 767 significant decimal digits suffice for an exact binary64 expansion
// (the largest relevant integer is below 2^53 * 5^1074). Round once in decimal,
// then parse back to binary64, exactly as Number(n.toPrecision(...)) does.
pub(crate) fn rounded(value: f64, fixed_places: Option<i32>) -> f64 {
    if value == 0.0 {
        return 0.0;
    }
    let exact = format!("{:.767e}", value.abs());
    let (mantissa, exponent) = exact.split_once('e').unwrap();
    let exponent = exponent.parse::<i32>().unwrap();
    let keep = fixed_places.map_or(15, |places| exponent + 1 + places);
    if keep < 0 {
        return 0.0;
    }
    // For toFixed we only reach this branch below 1e21, with at most 14 places.
    let mut digits = mantissa.bytes().filter(u8::is_ascii_digit);
    let mut integer = 0_u128;
    for digit in digits.by_ref().take(keep as usize) {
        integer = integer * 10 + u128::from(digit - b'0');
    }
    if digits.next().unwrap() >= b'5' {
        integer += 1;
    }
    let scale = exponent + 1 - keep;
    let result: f64 = format!("{integer}e{scale}").parse().unwrap();
    result.copysign(value)
}

/// Parse a committed length as millimetres. Invalid input has the JS NaN sentinel.
pub fn parse_length(text: &str, unit: &str) -> f64 {
    if !matches!(unit, "mm" | "in") {
        return f64::NAN;
    }
    let normalized = text
        .trim_matches(space)
        .to_lowercase()
        .replace('−', "-")
        .replace('″', "\"");
    if normalized.is_empty() || normalized.encode_utf16().count() > 100 {
        return f64::NAN;
    }
    let mut value = normalized.as_str();
    let mut inches = unit == "in";
    // All other suffixes remain in the input and fail the numeric grammar below.
    for suffix in ["mm", "inches", "inch", "in", "\""] {
        if let Some(bare) = value.strip_suffix(suffix) {
            value = bare.trim_matches(space);
            inches = suffix != "mm";
            break;
        }
    }
    parse_scalar(value, if inches { MM_PER_INCH } else { 1.0 })
}

// Apply the unit factor before the single toPrecision(15) rounding, including
// rates, acceleration, area and volume (src/ui/units.js::parseMeasure).
pub(crate) fn parse_scalar(value: &str, factor: f64) -> f64 {
    let mut n = if value.contains('/') {
        fraction(value).unwrap_or(f64::NAN)
    } else if value
        .bytes()
        .all(|c| c.is_ascii_digit() || matches!(c, b'+' | b'-' | b'.' | b',' | b'e'))
    {
        value.replace(',', ".").parse::<f64>().unwrap_or(f64::NAN)
    } else {
        f64::NAN
    };
    n *= factor;
    if n.is_finite() {
        rounded(n, None)
    } else {
        f64::NAN
    }
}

pub fn display_length(metric: f64, unit: &str) -> f64 {
    if unit == "in" {
        metric / MM_PER_INCH
    } else {
        metric
    }
}

// Number.toString chooses the even significand for equally close shortest decimals.
// Keep Rust's shortest candidate if the even one would not round-trip.
pub(crate) fn js_number(value: f64) -> String {
    if value == 0.0 {
        return "0".into();
    }
    let shortest = format!("{:e}", value.abs());
    let (fraction, _) = shortest.split_once('e').unwrap();
    let precision = fraction.split_once('.').map_or(0, |(_, part)| part.len());
    let nearest = format!("{:.*e}", precision, value.abs());
    let repr = if nearest.parse::<f64>().ok() == Some(value.abs()) {
        &nearest
    } else {
        &shortest
    };
    let (mantissa, power) = repr.split_once('e').unwrap();
    let exponent = power.parse::<i32>().unwrap();
    let sign = if value.is_sign_negative() { "-" } else { "" };
    if !(-6..21).contains(&exponent) {
        return format!("{sign}{mantissa}e{exponent:+}");
    }
    let digits = mantissa.replace('.', "");
    if exponent < 0 {
        return format!("{sign}0.{}{digits}", "0".repeat((-exponent - 1) as usize));
    }
    let split = exponent as usize + 1;
    if split >= digits.len() {
        return format!("{sign}{digits}{}", "0".repeat(split - digits.len()));
    }
    format!("{sign}{}.{}", &digits[..split], &digits[split..])
}

/// Format a canonical numeric length for display. A blank field is supplied as NaN.
pub fn format_length(metric: f64, unit: &str) -> String {
    if !metric.is_finite() {
        return String::new();
    }
    let value = display_length(metric, unit);
    if value == 0.0 || value.abs() >= 1e21 {
        return js_number(value);
    }
    let places = (4 - value.abs().log10().floor() as i32).clamp(6, 14);
    js_number(rounded(value, Some(places)))
}
