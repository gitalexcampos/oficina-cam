//! src/ui/units.js, src/ui/unit-fields.js. Displayed text never feeds the
//! canonical metric value during a refresh or language/unit switch.
use super::{catalog::FIELDS, Language, Unit};
use crate::length::{format_length, js_number, parse_scalar, rounded, space};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Measure {
    Length,
    Feed,
    Acceleration,
    SurfaceSpeed,
    PerTooth,
    PerRev,
    Area,
    Volume,
}

impl Measure {
    pub fn field(id: &str, form_editor: bool) -> Option<Self> {
        match FIELDS.binary_search_by(|entry| entry.0.cmp(id)) {
            Ok(i) => Some(FIELDS[i].1),
            Err(_) => form_editor.then_some(Self::Length),
        }
    }

    pub fn fields() -> &'static [(&'static str, Self)] {
        FIELDS
    }

    fn spec(self) -> (&'static str, &'static str, f64) {
        match self {
            Self::Length => ("mm", "in", 25.4),
            Self::Feed => ("mm/min", "in/min", 25.4),
            Self::Acceleration => ("mm/s²", "in/s²", 25.4),
            Self::SurfaceSpeed => ("m/min", "ft/min", 0.3048),
            Self::PerTooth => ("mm/tooth", "in/tooth", 25.4),
            Self::PerRev => ("mm/rev", "in/rev", 25.4),
            Self::Area => ("mm²", "in²", 645.16),
            Self::Volume => ("mm³", "in³", 16387.064),
        }
    }

    pub fn suffix(self, unit: Unit) -> &'static str {
        let (mm, inch, _) = self.spec();
        if unit == Unit::In {
            inch
        } else {
            mm
        }
    }

    pub fn display(self, metric: f64, unit: Unit) -> f64 {
        if unit == Unit::In {
            metric / self.spec().2
        } else {
            metric
        }
    }

    pub fn format(self, metric: f64, unit: Unit) -> String {
        format_length(self.display(metric, unit), "mm")
    }

    pub fn parse(self, text: &str, unit: Unit) -> f64 {
        let text = text
            .trim_matches(space)
            .to_lowercase()
            .replace('−', "-")
            .replace('″', "\"");
        if text.is_empty() || text.encode_utf16().count() > 100 {
            return f64::NAN;
        }
        let (mm, inch, scale) = self.spec();
        let simple = !matches!(self, Self::SurfaceSpeed | Self::Area | Self::Volume);
        let extras = match self {
            Self::Area => &["mm^2", "mm2", "in^2", "in2"][..],
            Self::Volume => &["mm^3", "mm3", "in^3", "in3"],
            Self::Acceleration => &["mm/s^2", "mm/s2", "in/s^2", "in/s2"],
            _ => &[],
        };
        for (i, suffix) in extras.iter().enumerate() {
            if let Some(value) = text.strip_suffix(suffix) {
                return parse_scalar(value.trim_matches(space), if i < 2 { 1.0 } else { scale });
            }
        }
        if let Some(value) = text.strip_suffix(mm) {
            return parse_scalar(value.trim_matches(space), 1.0);
        }
        if let Some(value) = text.strip_suffix(inch) {
            return parse_scalar(value.trim_matches(space), scale);
        }
        if simple {
            for suffix in ["mm", "inches", "inch", "in", "\""] {
                if let Some(value) = text.strip_suffix(suffix) {
                    return parse_scalar(
                        value.trim_matches(space),
                        if suffix == "mm" { 1.0 } else { scale },
                    );
                }
            }
        }
        parse_scalar(&text, if unit == Unit::In { scale } else { 1.0 })
    }
}

/// Empty is distinct from an invalid expression and from zero. Values entered
/// in an unbound metric number input retain the original decimal string.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct MeasureField {
    kind: Measure,
    unit: Unit,
    shown: String,
    canonical: String,
    expression: bool,
}

impl MeasureField {
    pub fn new(kind: Measure, unit: Unit, metric: &str) -> Self {
        let mut field = Self {
            kind,
            unit,
            shown: String::new(),
            canonical: String::new(),
            expression: unit == Unit::In,
        };
        field.write(metric);
        field
    }

    pub fn shown(&self) -> &str {
        &self.shown
    }
    pub fn canonical(&self) -> &str {
        &self.canonical
    }
    pub fn number(&self) -> f64 {
        self.canonical.parse().unwrap_or(f64::NAN)
    }

    pub fn write(&mut self, metric: &str) {
        let text = metric.trim_matches(space);
        self.canonical = if text.parse::<f64>().is_ok_and(f64::is_finite) {
            text.to_owned()
        } else {
            String::new()
        };
        self.present();
    }

    fn present(&mut self) {
        if self.canonical == "NaN" {
            return;
        }
        if self.unit == Unit::Mm {
            self.shown.clone_from(&self.canonical);
        } else {
            self.shown = self.kind.format(self.number(), self.unit);
        }
    }

    pub fn switch(&mut self, unit: Unit) {
        if unit != self.unit {
            self.unit = unit;
            self.blur();
        }
    }

    pub fn blur(&mut self) {
        if self.canonical != "NaN" {
            self.expression = self.unit == Unit::In;
            self.present();
        }
    }

    /// Complete input buffer. An unchanged rounded presentation is not a new edit.
    pub fn edit(&mut self, raw: &str) {
        if raw == self.shown {
            return;
        }
        self.shown = raw.to_owned();
        self.expression |= raw
            .bytes()
            .any(|b| !matches!(b, b'0'..=b'9' | b'.' | b'e' | b'E' | b'+' | b'-'));
        self.canonical = if raw.trim_matches(space).is_empty() {
            String::new()
        } else if !self.expression {
            if raw.parse::<f64>().is_ok_and(f64::is_finite) {
                raw.to_owned()
            } else {
                String::new()
            }
        } else {
            let number = self.kind.parse(raw, self.unit);
            if number.is_finite() {
                js_number(number)
            } else {
                "NaN".to_owned()
            }
        };
    }

    /// Returns false for native metric spinners (handled by the numeric editor).
    pub fn step_expression(
        &mut self,
        up: bool,
        step: f64,
        min: Option<f64>,
        max: Option<f64>,
    ) -> bool {
        if !self.expression {
            return false;
        }
        let current = self.number();
        let value = if current.is_finite() { current } else { 0.0 };
        let delta = if step == 0.0 || !step.is_finite() {
            1.0
        } else {
            step
        };
        let mut next = value + if up { delta } else { -delta };
        if let Some(limit) = max.filter(|n| n.is_finite()) {
            next = next.min(limit);
        }
        if let Some(limit) = min.filter(|n| n.is_finite()) {
            next = next.max(limit);
        }
        let text = if next.is_finite() {
            js_number(rounded(next, None))
        } else {
            String::new()
        };
        self.write(&text);
        true
    }

    pub fn validation(
        &self,
        language: Language,
        min: Option<f64>,
        max: Option<f64>,
    ) -> Option<String> {
        if self.canonical.is_empty() {
            return None;
        }
        let value = self.number();
        if !value.is_finite() {
            return Some(language.unit_text("Medida inválida").to_owned());
        }
        let (symbol, limit) = match (min, max) {
            (Some(n), _) if value < n => ("≥", n),
            (_, Some(n)) if value > n => ("≤", n),
            _ => return None,
        };
        let text = self.kind.format(limit, self.unit);
        Some(format!("{symbol} {text} {}", self.kind.suffix(self.unit)))
    }
}
