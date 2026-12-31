//! Faceamento, #diameter in a metric project (src/index.html:79).
//! src/ui/unit-fields.js:65-205 and the pt-BR Edge records in validity/measured.
//! Validity describes the editor only. The CAM command has separate checks.

use crate::length::parse_length;

const MIN: f64 = 0.1;
const STEP: f64 = 0.1;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct DiameterValidity {
    pub valid: bool,
    pub bad_input: bool,
    pub range_underflow: bool,
    pub range_overflow: bool,
    pub step_mismatch: bool,
    pub value_missing: bool,
    pub custom_error: bool,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct DiameterState {
    raw: String,
    canonical: String,
    expression: bool,
    focused: bool,
}

impl Default for DiameterState {
    fn default() -> Self {
        Self::new("4")
    }
}

fn space(c: char) -> bool {
    c == '\u{feff}' || (c.is_whitespace() && c != '\u{85}')
}

// String(Number(...)) for millimetres already rounded to 15 significant digits.
fn decimal(n: f64) -> String {
    if n == 0.0 {
        "0".into()
    } else if n.abs() >= 1e21 {
        format!("{n:e}").replace('e', "e+")
    } else if n.abs() < 1e-6 {
        format!("{n:e}")
    } else {
        n.to_string()
    }
}

fn pt_br(number: &str) -> String {
    number.replace('.', ",")
}

fn expression_key(c: char) -> bool {
    space(c)
        || matches!(c, '/' | ',' | '"' | '\u{2033}')
        || (c.is_ascii_alphabetic() && !c.eq_ignore_ascii_case(&'e'))
}

impl DiameterState {
    /// Start with the metric .value supplied by the tool, before focus.
    pub fn new(initial: &str) -> Self {
        Self {
            raw: initial.into(),
            canonical: initial.into(),
            expression: false,
            focused: false,
        }
    }

    pub fn focus(&mut self) {
        self.focused = true;
    }

    pub fn focused(&self) -> bool {
        self.focused
    }

    pub fn input_type(&self) -> &'static str {
        if self.expression {
            "text"
        } else {
            "number"
        }
    }

    /// Editing buffer. Numeric control values have a dot even when displayed with a comma.
    pub fn raw(&self) -> &str {
        &self.raw
    }

    /// Metric .value, including the distinct "" and "NaN" sentinels.
    pub fn canonical(&self) -> &str {
        &self.canonical
    }

    pub fn number(&self) -> f64 {
        self.canonical.parse().unwrap_or(f64::NAN)
    }

    pub fn presentation_pt_br(&self) -> String {
        if self.expression {
            self.raw.clone()
        } else {
            pt_br(&self.raw)
        }
    }

    /// Full buffer after the edit, not a key or a localized rendering. Selection,
    /// caret, modifiers and native keyboard filtering are the host's responsibility.
    pub fn input(&mut self, raw: &str) {
        self.expression |= raw.chars().any(expression_key);
        self.raw = raw.into();
        self.canonical = if self.expression {
            if raw.trim_matches(space).is_empty() {
                String::new()
            } else {
                decimal(parse_length(raw, "mm"))
            }
        } else if raw.parse::<f64>().is_ok_and(f64::is_finite) {
            raw.into()
        } else {
            String::new()
        };
    }

    /// In the reference an expression paste selects and replaces the whole field.
    pub fn paste(&mut self, raw: &str) {
        self.expression |= raw
            .bytes()
            .any(|c| !matches!(c, b'0'..=b'9' | b'.' | b'e' | b'E' | b'+' | b'-'));
        self.input(raw);
    }

    pub fn blur(&mut self) {
        self.focused = false;
        if self.expression && self.canonical != "NaN" {
            self.raw.clone_from(&self.canonical);
            self.expression = false;
        }
    }

    pub fn arrow_up(&mut self) {
        self.arrow(1.0);
    }

    pub fn arrow_down(&mut self) {
        self.arrow(-1.0);
    }

    fn arrow(&mut self, direction: f64) {
        let n = self.number();
        let current = if n.is_finite() { n } else { 0.0 };
        let next = if self.expression {
            // keydown: preserve the offset of fractions from the native step grid.
            // Parsing the round-tripping decimal reuses units.js toPrecision(15).
            let value = (current + direction * STEP).max(MIN);
            parse_length(&format!("{value:e}"), "mm")
        } else {
            // Native spinner advances to a grid point in tenths of a millimetre.
            let tenths = current * 10.0;
            let base = if direction > 0.0 {
                tenths.floor()
            } else {
                tenths.ceil()
            };
            ((base + direction) / 10.0).max(MIN)
        };
        self.canonical = if next.is_finite() {
            decimal(next)
        } else {
            String::new()
        };
        self.raw.clone_from(&self.canonical);
    }

    pub fn validity(&self) -> DiameterValidity {
        let n = self.number();
        let bad_input = !self.expression && !self.raw.is_empty() && !n.is_finite();
        let range_underflow = !self.expression && n < MIN;
        let step_mismatch = !self.expression && n.is_finite() && (n * 10.0).fract() != 0.0;
        let custom_error =
            self.expression && !self.canonical.is_empty() && (!n.is_finite() || n < MIN);
        DiameterValidity {
            valid: !(bad_input || range_underflow || step_mismatch || custom_error),
            bad_input,
            range_underflow,
            range_overflow: false,
            step_mismatch,
            value_missing: false,
            custom_error,
        }
    }

    /// pt-BR strings for the measured Edge states and unit-fields.js custom bounds.
    pub fn message_pt_br(&self) -> String {
        let validity = self.validity();
        let n = self.number();
        if validity.custom_error {
            if n.is_finite() {
                "\u{2265} 0.1 mm".into()
            } else {
                "Medida inv\u{e1}lida".into()
            }
        } else if validity.range_underflow {
            "O valor deve ser maior ou igual a 0,1.".into()
        } else if validity.step_mismatch {
            let lower = pt_br(&decimal((n * 10.0).floor() / 10.0));
            let upper = pt_br(&decimal((n * 10.0).ceil() / 10.0));
            format!("Digite um valor v\u{e1}lido. Os dois valores v\u{e1}lidos mais pr\u{f3}ximos s\u{e3}o {lower} e {upper}.")
        } else {
            String::new()
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fraction_keeps_offset_until_tab() {
        let mut d = DiameterState::default();
        d.focus();
        d.input("1/4 in");
        assert_eq!(d.raw(), "1/4 in");
        assert_eq!(d.canonical(), "6.35");
        d.arrow_up();
        assert_eq!(d.presentation_pt_br(), "6.45");
        d.arrow_down();
        assert_eq!(d.presentation_pt_br(), "6.35");
        assert!(d.validity().valid);
        d.blur();
        assert!(!d.focused());
        assert_eq!(d.input_type(), "number");
        assert_eq!(d.presentation_pt_br(), "6,35");
        assert_eq!(d.canonical(), "6.35");
        assert!(d.validity().step_mismatch);
    }

    #[test]
    fn invalid_expression_survives_blur() {
        let mut d = DiameterState::default();
        d.focus();
        d.input("1/0");
        d.blur();
        assert_eq!(d.raw(), "1/0");
        assert_eq!(d.canonical(), "NaN");
        assert!(d.number().is_nan());
        assert!(d.validity().custom_error);
        assert_eq!(d.input_type(), "text");
    }

    #[test]
    fn blank_is_optional_and_zero_is_underflow() {
        let mut d = DiameterState::default();
        d.input("");
        assert_eq!(d.canonical(), "");
        assert!(d.number().is_nan() && d.validity().valid);
        d.input("0");
        assert!(d.validity().range_underflow);
        assert!(!d.validity().custom_error);
    }

    #[test]
    fn numeric_spinner_stays_numeric() {
        let mut d = DiameterState::default();
        d.arrow_up();
        assert_eq!(d.presentation_pt_br(), "4,1");
        d.arrow_down();
        assert_eq!(d.input_type(), "number");
        assert_eq!(d.canonical(), "4");
    }

    #[test]
    fn comma_paste_separates_raw_and_metric() {
        let mut d = DiameterState::default();
        d.paste("6,5");
        assert_eq!(d.input_type(), "text");
        assert_eq!(d.raw(), "6,5");
        assert_eq!(d.canonical(), "6.5");
        d.blur();
        assert_eq!(d.input_type(), "number");
        assert_eq!(d.raw(), "6.5");
        assert_eq!(d.presentation_pt_br(), "6,5");
    }
}
