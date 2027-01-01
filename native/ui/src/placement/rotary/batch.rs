//! Local indexed previews. A repeat uses only a successful single calculation
//! from this panel. Snapshots cannot supply a calculated or selected result.
use super::*;
use egui::Ui;

#[derive(Default)]
pub(super) struct Batch {
    enabled: bool,
    review: bool,
    pub(super) multiple: bool,
    extras: Vec<f64>,
    calculation: Option<Value>,
    copies: Option<Value>,
    expanded: bool,
    #[cfg(target_arch = "wasm32")]
    queued: Option<Value>,
    #[cfg(target_arch = "wasm32")]
    busy: bool,
}

fn angle_key(angle: f64) -> i64 {
    ((angle * 1000.).round() as i64).rem_euclid(360000)
}

impl Batch {
    pub(super) fn new(input: &Value) -> Self {
        let p = &input["p"];
        let axis = &input["machine"]["rotaryA"];
        let state = &input["state"];
        let enabled = input["action"] == "preview"
            && p["operation"] == "drill"
            && p["tool"] == "drill"
            && axis["chuck"].is_null()
            && axis["tailstock"].is_null()
            && state["editing"] != true
            && state["busy"] != true
            && state["pendingRotation"] != true
            && state["stockEdited"] != true;
        Self {
            enabled,
            review: input["needsAreaReview"] == true,
            ..Self::default()
        }
    }

    pub(super) fn selected(&self, angle: f64, current: f64) -> bool {
        angle == current || self.multiple && self.extras.contains(&angle)
    }

    pub(super) fn can_toggle(&self, angle: f64, current: f64) -> bool {
        !self.multiple || angle_key(angle) != angle_key(current)
    }

    pub(super) fn invalidate(&mut self) {
        #[cfg(target_arch = "wasm32")]
        {
            self.queued = None;
            self.busy = false;
        }
        self.calculation = None;
        self.copies = None;
        self.expanded = false;
    }

    pub(super) fn edit_repeat(&mut self) {
        self.copies = None;
    }

    pub(super) fn output(&self) -> Option<&Value> {
        self.copies.as_ref().or(self.calculation.as_ref())
    }
}

impl Rotary {
    fn available(&self) -> bool {
        self.batch.enabled && (self.locked.is_empty() || self.locked == "locked")
    }

    fn reset_batch(&mut self) {
        self.batch.invalidate();
        self.batch.extras.clear();
        self.fields.insert("extra-angle", String::new());
        self.failure.clear();
    }

    pub(super) fn changed_geometry(&mut self) {
        self.reset_batch();
        self.batch.multiple = false;
        // The manual holes belong to the original pose. Reopen from a newly
        // resolved selection after changing the angle, mounting or stock.
        self.batch.review = true;
    }

    fn pending(&self) -> bool {
        number(&self.fields["angle"]) != self.applied["view"]["angle"].as_f64()
    }

    pub(super) fn extra(&mut self, value: Option<f64>, toggle: bool) -> Result<(), String> {
        let a = value.ok_or("badAngle")?;
        if a.abs() > 360. || ((a * 1000.).round() - a * 1000.).abs() > 1e-7 {
            return Err("badAngle".into());
        }
        let axis = &self.request["machine"]["rotaryA"];
        if !axis.is_null() {
            let check =
                json!({"probe":"grip","axis":axis,"config":self.applied["config"],"angle":a});
            compare(check, || false)?;
        }
        let extras = &mut self.batch.extras;
        if let Some(i) = extras.iter().position(|v| *v == a).filter(|_| toggle) {
            extras.remove(i);
        } else {
            let current = self.applied["view"]["angle"].as_f64().ok_or("badAngle")?;
            if std::iter::once(current)
                .chain(extras.iter().copied())
                .any(|v| angle_key(v) == angle_key(a))
            {
                return Err("sameAngle".into());
            }
            if self.request["entries"].as_array().map_or(0, Vec::len) + extras.len() + 2 > 20 {
                return Err("batchLimit".into());
            }
            extras.push(a);
        }
        self.batch.invalidate();
        self.fields.insert("extra-angle", String::new());
        self.failure.clear();
        Ok(())
    }

    fn calculate(&mut self) -> Result<(), String> {
        self.batch.invalidate();
        if self.pending() {
            return Err("pending".into());
        }
        if self.batch.review {
            return Err("GEOMETRY_REVIEW_REQUIRED".into());
        }
        let mut request = self.request.clone();
        if self.batch.multiple {
            request["action"] = json!("batch");
            request["extra"] = json!(self.batch.extras);
            request["unapplied"] = json!(!self.fields["extra-angle"].is_empty());
        } else {
            request["action"] = json!("drill");
        }
        #[cfg(not(target_arch = "wasm32"))]
        {
            self.batch.calculation = Some(compare(request, || false)?);
        }
        #[cfg(target_arch = "wasm32")]
        {
            self.batch.queued = Some(request);
            self.batch.busy = true;
        }
        self.failure.clear();
        Ok(())
    }

    #[cfg(target_arch = "wasm32")]
    pub fn take_indexed(&mut self) -> Option<Value> {
        self.batch.queued.take()
    }

    #[cfg(target_arch = "wasm32")]
    pub fn calculating(&self) -> bool {
        self.batch.busy
    }

    #[cfg(target_arch = "wasm32")]
    pub fn finish_indexed(&mut self, result: Result<Value, String>) {
        if !self.batch.busy || self.batch.queued.is_some() {
            return;
        }
        self.batch.busy = false;
        match result {
            Ok(value) if value["results"].as_array().is_some_and(|v| !v.is_empty()) => {
                self.batch.calculation = Some(value);
                self.failure.clear();
            }
            Ok(_) => self.failure = "invalid".into(),
            Err(e) => self.failure = e,
        }
    }

    fn repeat(&mut self) -> Result<(), String> {
        self.batch.edit_repeat();
        if self.batch.multiple || self.batch.calculation.is_none() {
            return Err("only".into());
        }
        let mut request = self.request.clone();
        request["action"] = json!("repeat");
        for key in ["count", "pitch"] {
            request[key] = json!(number(&self.fields[key]).ok_or("invalid")?);
        }
        let proposal = compare(request, || false)?;
        self.batch.copies = Some(proposal);
        self.batch.expanded = false;
        self.failure.clear();
        Ok(())
    }

    pub(super) fn order(&self) -> String {
        std::iter::once(display(&self.applied["view"]["angle"]))
            .chain(self.batch.extras.iter().map(|n| n.to_string()))
            .map(|v| format!("{v}°"))
            .collect::<Vec<_>>()
            .join(" · ")
    }

    pub(super) fn positions(&self) -> String {
        let Some(output) = self.batch.output() else {
            return String::new();
        };
        let axis = self.axis();
        if let Some(copies) = output["copies"].as_array() {
            return copies
                .iter()
                .map(|p| format!("{axis} {}°", display(&p["rotaryAngle"])))
                .collect::<Vec<_>>()
                .join(" · ");
        }
        output["results"]
            .as_array()
            .into_iter()
            .flatten()
            .map(|result| format!("{axis} {}°", display(&result["p"]["rotaryAngle"])))
            .collect::<Vec<_>>()
            .join(" · ")
    }

    pub(super) fn multi_control(&mut self, ui: &mut Ui) {
        if !self.available() || self.batch.review {
            return;
        }
        let mut selected = self.batch.multiple;
        let response = ui.checkbox(&mut selected, self.label("batch"));
        self.track("multiple", &response);
        if response.changed() {
            if self.pending() {
                self.failure = "pending".into();
            } else {
                self.reset_batch();
                self.batch.multiple = selected;
            }
        }
    }

    fn extra_controls(&mut self, ui: &mut Ui) {
        ui.horizontal_wrapped(|ui| {
            ui.label(format!("{}°", display(&self.applied["view"]["angle"])));
            for index in 0..self.batch.extras.len() {
                let angle = self.batch.extras[index];
                let response = ui
                    .button(format!("{angle}° ×"))
                    .on_hover_text(format!("{} {angle}°", self.label("removeAngle")));
                if self.track(&format!("remove-{}", index + 1), &response) {
                    if let Err(message) = self.extra(Some(angle), true) {
                        self.failure = message;
                    }
                    break;
                }
            }
        });
        ui.horizontal_wrapped(|ui| {
            let enter = self.numeric(ui, "extra-angle");
            let add = ui.button(self.label("addAngle"));
            if self.track("add-angle", &add) || enter {
                if let Err(message) = self.extra(number(&self.fields["extra-angle"]), false) {
                    self.failure = message;
                }
            }
        });
        ui.small(self.label("batchHint"));
    }

    pub(super) fn plan_controls(&mut self, ui: &mut Ui) {
        if !self.available() {
            return;
        }
        if self.batch.review {
            ui.small(self.label("review"));
            return;
        }
        if self.batch.multiple {
            self.extra_controls(ui);
        }
        #[cfg(target_arch = "wasm32")]
        if self.batch.busy {
            let cancel = ui.button(self.lang.text("Cancelar"));
            if self.track("cancel-calculation", &cancel) {
                self.batch.invalidate();
            }
            return;
        }
        ui.horizontal_wrapped(|ui| {
            let run = ui.add_enabled(
                !self.edited,
                egui::Button::new(self.lang.text("Calcular percurso →")),
            );
            if self.track("calculate", &run) {
                if let Err(message) = self.calculate() {
                    self.failure = message;
                }
            }
            if !self.batch.multiple && self.batch.calculation.is_some() {
                let open = ui.selectable_label(self.batch.expanded, self.label("repeat"));
                if self.track("repeats", &open) {
                    self.batch.expanded = !self.batch.expanded;
                }
            }
        });
        if self.batch.expanded {
            ui.horizontal_wrapped(|ui| {
                self.numeric(ui, "count");
                self.numeric(ui, "pitch");
                let repeat = ui.button(self.label("repeat"));
                if self.track("repeat", &repeat) {
                    if let Err(message) = self.repeat() {
                        self.failure = message;
                    }
                }
            });
            ui.small(self.label("only"));
        }
        if self.batch.output().is_some() {
            ui.strong(self.positions());
        }
    }
}
