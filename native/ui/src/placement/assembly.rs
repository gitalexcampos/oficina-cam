//! Fixed stock and instance controls from src/assembly/assembly-ui.js.
//! The display retains editable strings. Only validated instance commands
//! replace the in-memory layout, operation selections and draft together.
use crate::localization::Language;
use oficina_project_probe::machining::{compare, json, Value};
use std::collections::BTreeMap;

mod controls;
mod labels;
mod step;
mod targets;

const INVALID: &str = "assembly.invalid";
const SAMPLE: &str = "Superfície de exemplo";
const AXES: [&str; 3] = ["X", "Y", "Z"];
const NEAR: [&str; 3] = ["left", "front", "bottom"];
const FAR: [&str; 3] = ["right", "back", "top"];
const MARGINS: [(&str, &str); 4] = [
    ("marginX", "Margem X · mm"),
    ("marginY", "Margem Y · mm"),
    ("top", "Margem superior · mm"),
    ("bottomMargin", "Margem inferior · mm"),
];
const PATTERN: [(&str, &str); 4] = [
    ("asm-columns", "columns"),
    ("asm-rows", "rows"),
    ("asm-gap-x", "gapX"),
    ("asm-gap-y", "gapY"),
];

pub struct Assembly {
    state: Value,
    lang: Language,
    fields: BTreeMap<String, String>,
    targets: BTreeMap<String, egui::Pos2>,
    pattern: bool,
    center: bool,
    focus_columns: bool,
    dirty: std::collections::BTreeSet<String>,
    reason: String,
    imports: Vec<Value>,
    import_errors: Vec<(String, String)>,
    holes: step::Detection,
    drawing: step::drawing::Drawing,
    showing_targets: bool,
}

// Number(n.toFixed(6)). Avoid changing the unedited coordinates to their
// display precision. Halfway values in toFixed round away from zero.
fn display(n: f64) -> String {
    let x = n.abs();
    let lo = (x * 1e6).floor();
    let ticks = if x.mul_add(1e6, -(lo + 0.5)) >= 0. {
        lo + 1.
    } else {
        lo
    };
    if ticks == 0. {
        "0".into()
    } else {
        (ticks / 1e6).copysign(n).to_string()
    }
}

impl Assembly {
    pub fn new(mut request: Value, lang: Language) -> Result<Self, String> {
        if request["probe"] != "instances" {
            return Err(INVALID.into());
        }
        if [
            &request,
            &request["job"],
            &request["jobContext"],
            &request["setup"],
        ]
        .iter()
        .any(|s| {
            !s["originGeometry"].is_null()
                || s.get("fixtures")
                    .is_some_and(|v| v.as_array().is_none_or(|a| !a.is_empty()))
        }) {
            return Err("assembly.unsupported".into());
        }
        // Opening a panel is a read. Never execute an action from a snapshot.
        request["action"] = if request["layout"].is_object() {
            json!({"kind":"select","id":request["layout"]["selectedId"]})
        } else if request["single"].is_object() {
            json!({"kind":"single"})
        } else {
            return Err(INVALID.into());
        };
        let imports = match request.get_mut("imports") {
            Some(v) => v.as_array_mut().map(std::mem::take).ok_or(INVALID)?,
            None => Vec::new(),
        };
        let state = compare(request, || false)?;
        let mut panel = Self {
            state,
            lang,
            fields: BTreeMap::new(),
            targets: BTreeMap::new(),
            pattern: false,
            center: true,
            focus_columns: false,
            dirty: Default::default(),
            reason: String::new(),
            imports,
            import_errors: Vec::new(),
            holes: Default::default(),
            drawing: Default::default(),
            showing_targets: false,
        };
        for ((id, _), value) in PATTERN.into_iter().zip(["2", "2", "5", "5"]) {
            panel.fields.insert(id.into(), value.into());
        }
        panel.sync();
        Ok(panel)
    }

    pub fn output(&self) -> Value {
        self.state.clone()
    }
    pub fn error(&self) -> String {
        self.reason.clone()
    }
    pub fn target(&self, id: &str) -> Option<egui::Pos2> {
        self.targets.get(id).copied()
    }

    fn label(&self, key: &str) -> &'static str {
        labels::label(self.lang, key)
    }
    fn layout(&self) -> &Value {
        &self.state["layout"]
    }
    fn items(&self) -> &[Value] {
        self.layout()["instances"]
            .as_array()
            .map_or(&[], Vec::as_slice)
    }
    fn selected(&self) -> usize {
        self.items()
            .iter()
            .position(|v| v["id"] == self.layout()["selectedId"])
            .expect("validated instance")
    }
    fn source(&self, part: &Value) -> &Value {
        self.layout()["sources"]
            .as_array()
            .and_then(|rows| rows.iter().find(|s| s["id"] == part["sourceId"]))
            .expect("validated source")
    }
    fn name(&self, item: &Value, source: &Value) -> String {
        if self.lang == Language::Tr
            && source["source"].is_null()
            && source["name"] == SAMPLE
            && item["name"] == SAMPLE
        {
            self.lang.text(SAMPLE).to_owned()
        } else {
            item["name"].as_str().unwrap_or_default().to_owned()
        }
    }
    fn has_entries(&self) -> bool {
        self.state["operations"]
            .as_array()
            .is_some_and(|rows| !rows.is_empty())
    }
    fn copies(&self, item: &Value) -> usize {
        self.items()
            .iter()
            .filter(|p| p["sourceId"] == item["sourceId"])
            .count()
    }
    fn protected(&self, item: &Value) -> Option<&'static str> {
        if self.items().len() == 1 {
            Some("assembly.last")
        } else if self.has_entries()
            && self.layout()["sources"][0]["id"] == item["sourceId"]
            && self.copies(item) == 1
        {
            Some("cannotDelete")
        } else {
            None
        }
    }
    fn source_line(&self) -> String {
        let part = &self.items()[self.selected()];
        let source = self.source(part);
        if self.items().len() == 1
            && !self.has_entries()
            && source["source"].is_null()
            && source["name"] == SAMPLE
        {
            return self.label("sample").to_owned();
        }
        format!(
            "{} · {}  /  {} · {}",
            self.label("source"),
            self.name(source, source),
            self.label("copies"),
            self.copies(part)
        )
    }
    pub fn text(&self, key: &str) -> String {
        if let Some(value) = self.target_text(key) {
            return value;
        }
        if let Some(value) = self.holes.text(key) {
            return value.into();
        }
        if let Some(v) = self.fields.get(key) {
            return v.clone();
        }
        if key == "assembly-mode" {
            return if self.layout().is_null() {
                "margins"
            } else {
                "fixed"
            }
            .to_owned();
        }
        if self.layout().is_null()
            && matches!(key, "asm-source" | "asm-selected" | "asm-remove-title")
        {
            return String::new();
        }
        match key {
            "asm-total" => format!("× {}", self.items().len()),
            "asm-source" => self.source_line(),
            "asm-selected" => self.layout()["selectedId"]
                .as_str()
                .unwrap_or_default()
                .into(),
            "asm-feedback" if !self.import_errors.is_empty() => self
                .import_errors
                .iter()
                .map(|(name, key)| format!("{} · {}", name, self.label(key)))
                .collect::<Vec<_>>()
                .join(" · "),
            "asm-feedback" if self.reason.is_empty() => String::new(),
            "asm-feedback" => self.label(&self.reason).into(),
            "asm-return" => self
                .label(if self.items().len() > 1 {
                    "oneOnly"
                } else {
                    "return"
                })
                .into(),
            "asm-remove-title" => self
                .protected(&self.items()[self.selected()])
                .map_or_else(String::new, |k| self.label(k).to_owned()),
            "asm-center-pattern" => self.center.to_string(),
            "asm-pattern-count" => {
                let count = self
                    .count()
                    .map_or_else(|| "—".to_owned(), |n| n.to_string());
                format!("{} · {}", self.label("count"), count)
            }
            _ => self
                .label(key.strip_prefix("asm-").unwrap_or(key))
                .to_owned(),
        }
    }

    fn sync(&mut self) {
        self.fields
            .retain(|k, _| PATTERN.iter().any(|&(key, _)| k.as_str() == key));
        self.dirty.clear();
        if self.layout().is_null() {
            let p = &self.state["draft"]["parameters"];
            for (field, _) in MARGINS {
                let value = p[field].as_f64().expect("validated margin");
                self.fields
                    .insert(format!("asm-{field}"), value.to_string());
            }
            return;
        }
        let index = self.selected();
        let part = &self.items()[index];
        let mut fields = vec![("asm-name".to_owned(), self.name(part, self.source(part)))];
        for i in 0..3 {
            let size = self.layout()["size"][i].as_f64().expect("stock");
            let span = self.state["geometry"]["transforms"][index]["size"][i]
                .as_f64()
                .expect("part");
            let min = part["position"][i].as_f64().expect("position");
            let rotation = part["rotation"][i].as_f64().expect("rotation");
            for (prefix, n) in [
                ("size", size),
                ("min", min),
                ("max", size - min - span),
                ("rot", rotation),
            ] {
                fields.push((format!("asm-{prefix}-{i}"), display(n)));
            }
        }
        self.fields.extend(fields);
    }

    // Local files arrive already decoded by the import adapter. The action
    // is issued by the button. A failed file never rolls back an earlier one.
    fn add_files(&mut self) {
        let mut errors = Vec::new();
        for item in std::mem::take(&mut self.imports) {
            self.submit(json!({"kind":"add","name":item["name"],"model":item["model"],"source":item["source"]}));
            if !self.reason.is_empty() {
                let name = item["name"]
                    .as_str()
                    .or_else(|| item["source"]["name"].as_str())
                    .unwrap_or_default();
                errors.push((name.to_owned(), self.reason.clone()));
            }
        }
        if let Some((_, key)) = errors.first() {
            self.reason = key.clone();
        }
        self.import_errors = errors;
    }

    fn submit(&mut self, action: Value) {
        self.import_errors.clear();
        let mut request = json!({"probe":"instances","layout":self.state["layout"],"operations":self.state["operations"]});
        if let Some(single) = self.state.get("single") {
            request["single"] = single.clone();
        }
        if let Some(draft) = self.state.get("draft") {
            request["draft"] = draft.clone();
        }
        request["action"] = action;
        match compare(request, || false) {
            Ok(next) => {
                let changed = next["layout"]["selectedId"] != self.layout()["selectedId"];
                if changed
                    || next["layout"]["instances"].as_array().map(Vec::len)
                        != Some(self.items().len())
                {
                    self.pattern = false;
                }
                let refresh = next["changed"] == true
                    || next["draft"]["parameters"] != self.state["draft"]["parameters"]
                    || next["layout"].is_null() != self.layout().is_null();
                self.state = next;
                self.reason.clear();
                if refresh {
                    self.holes.invalidate();
                    self.refresh_drawing();
                }
            }
            Err(message) => self.reason = message,
        }
        self.sync();
    }
    fn number(&self, key: &str) -> Option<f64> {
        self.fields
            .get(key)?
            .trim()
            .parse::<f64>()
            .ok()
            .filter(|v| v.is_finite())
    }
    fn count(&self) -> Option<f64> {
        let n = self.number("asm-columns")? * self.number("asm-rows")?;
        (n.is_finite() && n > 0. && n.fract() == 0.).then_some(n)
    }
    fn apply_pattern(&mut self) {
        let mut action = json!({"kind":"pattern","center":self.center});
        for (field, key) in PATTERN {
            action[key] = json!(self.number(field));
        }
        self.submit(action);
        if self.reason.is_empty() {
            self.pattern = false;
        }
    }
    fn commit_field(&mut self, key: &str) {
        if self.layout().is_null() {
            if let Some(axis) = MARGINS
                .iter()
                .position(|(field, _)| key.strip_prefix("asm-") == Some(*field))
            {
                self.submit(json!({"kind":"margin","axis":axis,"value":self.number(key)}));
            }
            return;
        }
        if key == "asm-name" {
            self.submit(json!({"kind":"rename","name":self.fields[key]}));
            return;
        }
        for axis in 0..3 {
            for kind in ["min", "max", "size", "rot"] {
                if key != format!("asm-{kind}-{axis}") {
                    continue;
                }
                let value = json!(self.number(key));
                if kind == "rot" {
                    let mut rotation = self.items()[self.selected()]["rotation"].clone();
                    rotation[axis] = value;
                    self.submit(json!({"kind":"rotate","rotation":rotation}));
                } else {
                    self.submit(json!({"kind":kind,"axis":axis,"value":value}));
                }
                return;
            }
        }
    }
}
