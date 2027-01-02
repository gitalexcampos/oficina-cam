//! Indexed 3+1 editor for a single part. The machine profile here is a local
//! snapshot. Only a successful geometry command can replace the applied pose.
mod batch;
mod controls;
mod labels;
mod notice;
mod orientation;
mod sequence;
mod sequence_labels;

use crate::localization::Language;
use egui::Pos2;
use oficina_project_probe::machining::{
    compare, indexed_access, indexed_hypot, json, machine_differs, Value,
};
use std::collections::BTreeMap;

const STOCK: [&str; 8] = [
    "length",
    "width",
    "height",
    "offsetY",
    "offsetZ",
    "fixtureRadius",
    "clearance",
    "degreesPerMinute",
];

pub struct Rotary {
    lang: Language,
    request: Value,
    applied: Value,
    targets: BTreeMap<String, Pos2>,
    batch: batch::Batch,
    fields: BTreeMap<&'static str, String>,
    cylinder: bool,
    reverse: bool,
    edited: bool,
    locked: String,
    failure: String,
    notice: String,
    status: String,
    side: Option<Value>,
    saved: Option<sequence::Saved>,
}

fn number(text: &str) -> Option<f64> {
    text.parse::<f64>().ok().filter(|n| n.is_finite())
}

fn display(value: &Value) -> String {
    match value.as_f64() {
        Some(0.) => "0".into(),
        Some(v) => v.to_string(),
        None => String::new(),
    }
}

impl Rotary {
    pub fn new(mut request: Value, lang: Language) -> Result<Self, String> {
        if request["probe"] != "poses"
            || !matches!(request["action"].as_str(), Some("preview" | "configure"))
        {
            return Err("invalid".into());
        }
        let applied = compare(request.clone(), || false)?;
        let batch = batch::Batch::new(&request);
        let saved = sequence::Saved::open(&mut request)?;
        request["action"] = json!("preview");
        request["config"] = applied["config"].clone();
        request["angle"] = applied["view"]["angle"].clone();
        // The same access check as Apply controls availability of the stock form.
        // An existing indexed project may allow positioning while stock is locked.
        let mut access = request.clone();
        access["action"] = json!("edit");
        access["fields"] = json!({});
        let locked = compare(access, || false).err().unwrap_or_default();
        let mut panel = Self {
            lang,
            request,
            applied,
            targets: BTreeMap::new(),
            batch,
            fields: BTreeMap::from([
                ("extra-angle", String::new()),
                ("count", "4".to_owned()),
                ("pitch", "90".to_owned()),
            ]),
            cylinder: false,
            reverse: false,
            edited: false,
            locked,
            failure: String::new(),
            notice: String::new(),
            status: String::new(),
            side: None,
            saved,
        };
        panel.load_rotation();
        panel.posed();
        panel.load_stock();
        panel.reset_angle();
        Ok(panel)
    }

    pub fn target(&self, id: &str) -> Option<Pos2> {
        self.targets.get(id).copied()
    }

    pub fn text(&self, key: &str) -> String {
        if let Some(k) = key.strip_prefix("label.") {
            return self.label(k).into();
        }
        match key {
            "shape" => self.shape().into(),
            "reverse" => self.reverse.to_string(),
            "axis" => self.axis().into(),
            "message" => self.message(),
            "note" => self.notice.clone(),
            "status" => self.status.clone(),
            "save" => self.add_label(),
            "multiple" => self.batch.multiple.to_string(),
            "order" => self.order(),
            "positions" => self.positions(),
            _ if key.starts_with("row-") => self.row_text(key),
            _ => self.fields.get(key).cloned().unwrap_or_default(),
        }
    }

    pub fn output(&self) -> Value {
        if let Some(saved) = &self.saved {
            return saved.output(self);
        }
        self.batch.output().unwrap_or(&self.applied).clone()
    }

    pub fn error(&self) -> String {
        if self.failure.is_empty() {
            self.locked.clone()
        } else {
            self.failure.clone()
        }
    }

    fn axis(&self) -> &'static str {
        if self.applied["frame"]["letter"] == "B" {
            "B"
        } else {
            "A"
        }
    }

    fn label(&self, key: &str) -> &'static str {
        self.lang.indexed_label(self.axis(), key)
    }

    fn message(&self) -> String {
        self.describe(&self.error())
    }

    fn describe(&self, error: &str) -> String {
        let (key, detail) = error.split_once(" · ").unwrap_or((error, ""));
        let label = self.label(match key {
            "GEOMETRY_REVIEW_REQUIRED" => "review",
            "UNSUPPORTED_OPERATION" => "unsupported",
            "Recálculo pendente" => "ui.queued",
            "Revise e confirme a região na aba Geometria." => "ui.reviewRegion",
            "Selecione de 1 a 1000 centros para furar." => "ui.chooseHoles",
            key => key,
        });
        if label.is_empty() {
            error.into()
        } else if detail.is_empty() {
            label.into()
        } else {
            format!("{label} · {detail}")
        }
    }

    fn shape(&self) -> &'static str {
        if self.cylinder {
            "cylinder"
        } else {
            "box"
        }
    }

    fn load_stock(&mut self) {
        let config = &self.applied["config"];
        self.cylinder = config["shape"] == "cylinder";
        self.reverse = config["reverse"] == true;
        for key in STOCK {
            let value = if key == "offsetY" {
                &self.applied["frame"]["offsetY"]
            } else {
                &config[key]
            };
            self.fields.insert(key, display(value));
        }
        self.edited = false;
        self.failure.clear();
        self.refresh_notice();
    }

    fn reset_angle(&mut self) {
        self.fields
            .insert("angle", display(&self.applied["view"]["angle"]));
    }

    fn select_shape(&mut self, cylinder: bool) {
        if cylinder == self.cylinder {
            return;
        }
        if cylinder {
            // The suggestion uses both draft dimensions before hiding height.
            let read = |k: &str| number(&self.fields[k]).unwrap_or(0.);
            let diagonal = indexed_hypot(read("width"), read("height"));
            self.fields
                .insert("width", ((diagonal * 1000.).ceil() / 1000.).to_string());
        }
        self.cylinder = cylinder;
        self.batch.invalidate();
        self.refresh_notice();
        self.edited = true;
        self.failure.clear();
    }

    fn stock_fields(&self) -> Result<Value, String> {
        let mut fields = json!({"shape":self.shape(),"reverse":self.reverse});
        for key in STOCK {
            if key != "height" || !self.cylinder {
                fields[key] = json!(number(&self.fields[key]).ok_or("invalid")?);
            }
        }
        if self.cylinder {
            fields["height"] = fields["width"].clone();
        }
        Ok(fields)
    }

    fn apply_stock(&mut self) -> Result<(), String> {
        if !self.edited {
            return Ok(());
        }
        let fields = self.stock_fields()?;
        let mut edit = self.request.clone();
        edit["action"] = json!("edit");
        edit["fields"] = fields;
        self.applied = compare(edit, || false)?;
        self.request["fitOnOrientation"] = json!(false);
        self.replaced();
        Ok(())
    }

    /// toggleIndexed after a new stock or orientation. The draft starts over.
    fn replaced(&mut self) {
        self.request["config"] = self.applied["config"].clone();
        self.clear_draft();
        self.posed();
        self.load_stock();
        self.reset_angle();
        self.status = self.label("next").into();
    }

    fn mount(&mut self, axis: &str) -> Result<(), String> {
        let mut machine = self.request["machine"].clone();
        machine["rotaryA"]["orientation"] = json!(axis);
        self.change_machine(machine)
    }

    /// applyProjectMachine. Every saved angle must fit the new axis before
    /// anything changes. Holes stay, because the part keeps its own frame.
    fn change_machine(&mut self, machine: Value) -> Result<(), String> {
        if self.working() {
            return Err("busy".into());
        }
        let mut change = self.request.clone();
        change["nextMachine"] = machine.clone();
        change["action"] = json!("change");
        let applied = compare(change, || false)?;
        let before = &self.request["machine"];
        let changed = machine_differs(before, &machine);
        if let Some(saved) = &mut self.saved {
            saved.list.machine(before, &machine)?;
        }
        self.applied = applied;
        self.request["machine"] = machine;
        self.request["fitOnOrientation"] = json!(false);
        self.batch.machine(&self.request);
        self.reset_extras();
        if changed {
            self.batch.invalidate();
            self.status = self.label("ui.changed").into();
        } else {
            self.batch.keep_first();
        }
        self.posed();
        self.load_stock();
        self.reset_angle();
        self.refresh_access();
        Ok(())
    }

    /// indexedFields. A pose can only raise the saved safe height. The side
    /// limits start over when the free length at the ends changes.
    fn posed(&mut self) {
        let minimum = self.applied["view"]["minSafe"].as_f64();
        let side = self.applied["minimumSide"].clone();
        let p = &mut self.request["p"];
        if let (Some(minimum), Some(safe)) = (minimum, p["safe"].as_f64()) {
            p["safe"] = json!(safe.max(minimum));
        }
        if self.side.as_ref().is_some_and(|old| *old != side) {
            if let Some(p) = p.as_object_mut() {
                p.remove("rotarySides");
            }
        }
        self.side = Some(side);
    }

    fn turn(&mut self, angle: Option<f64>) -> Result<(), String> {
        let state = &self.request["state"];
        if self.working() || state["busy"] == true || state["pendingRotation"] == true {
            return Err("busy".into());
        }
        let mut pose = self.request.clone();
        pose["angle"] = json!(angle.ok_or("badAngle")?);
        self.applied = compare(pose, || false)?;
        self.failure.clear();
        if self.request["angle"].as_f64() != angle {
            self.turned();
        }
        self.request["angle"] = self.applied["view"]["angle"].clone();
        self.posed();
        self.reset_angle();
        Ok(())
    }
}
