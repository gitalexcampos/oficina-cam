//! app.js::applyRotation in the indexed setup. Typing only marks the angles as
//! pending. The part turns after the whole new mounting has been accepted.
use super::*;
use egui::{Button, TextEdit, Ui};

const FIELDS: [(&str, &str); 3] = [
    ("rotateX", "ui.rotateX"),
    ("rotateY", "ui.rotateY"),
    ("rotateZ", "ui.rotateZ"),
];

// engine.js::rotateModel stores angles in this range.
fn wrap(angle: f64) -> f64 {
    ((angle % 360.) + 540.) % 360. - 180. + 0.
}

impl Rotary {
    pub(super) fn load_rotation(&mut self) {
        for (i, (key, _)) in FIELDS.into_iter().enumerate() {
            self.fields
                .insert(key, display(&self.request["rotation"][i]));
        }
    }

    fn can_orient(&self) -> bool {
        let state = &self.request["state"];
        let free = ["busy", "example", "editing", "draft"];
        !self.working()
            && !self.edited
            && free.iter().all(|key| state[*key] != true)
            && self.request["entries"].as_array().is_none_or(Vec::is_empty)
    }

    fn rotate(&mut self, angles: [Option<f64>; 3]) {
        match self.reorient(angles) {
            Ok(()) => self.failure.clear(),
            Err(reason) => {
                let detail = self.describe(&reason);
                self.failure = self.label("ui.rotationFailed").replace("{detail}", &detail);
            }
        }
    }

    fn reorient(&mut self, angles: [Option<f64>; 3]) -> Result<(), String> {
        let mut rotation = [0.; 3];
        for (out, angle) in rotation.iter_mut().zip(angles) {
            *out = angle
                .filter(|a| a.abs() <= 360_000.)
                .ok_or_else(|| self.label("ui.rotationInputs").to_owned())
                .map(wrap)?;
        }
        let mut request = self.request.clone();
        request["action"] = json!("reorient");
        request["nextRotation"] = json!(rotation);
        self.applied = compare(request, || false)?;
        self.request["rotation"] = json!(rotation);
        self.request["state"]["pendingRotation"] = json!(false);
        self.load_rotation();
        self.replaced();
        Ok(())
    }

    fn inputs(&self) -> [Option<f64>; 3] {
        FIELDS.map(|(key, _)| number(self.fields[key].trim()))
    }

    pub(super) fn orientation(&mut self, ui: &mut Ui) {
        ui.strong(self.label("ui.orientation"));
        ui.small(self.label("ui.orientationHint"));
        let mut action = None;
        ui.add_enabled_ui(self.can_orient(), |ui| {
            ui.columns(3, |columns| {
                for (i, (key, label)) in FIELDS.into_iter().enumerate() {
                    let ui = &mut columns[i];
                    let caption = ui.label(self.label(label));
                    let text = self.fields.get_mut(key).unwrap();
                    let field = TextEdit::singleline(text).id_salt(key).desired_width(70.);
                    let response = ui.add(field).labelled_by(caption.id);
                    self.track(key, &response);
                    if response.changed() {
                        self.request["state"]["pendingRotation"] = json!(true);
                        self.batch.invalidate();
                        self.failure.clear();
                        self.status = self.label("ui.pendingRotation").into();
                        self.refresh_access();
                    }
                    ui.horizontal(|ui| {
                        for (suffix, text, step) in [("minus", "−90°", -90.), ("plus", "+90°", 90.)]
                        {
                            let button = ui.button(text);
                            if self.track(&format!("{key}-{suffix}"), &button) {
                                let mut angles = self.inputs();
                                angles[i] = angles[i].map(|a| a + step);
                                action = Some(angles);
                            }
                        }
                    });
                }
            });
            let apply = ui.add_sized(
                [ui.available_width(), 24.],
                Button::new(self.label("ui.applyRotation")),
            );
            if self.track("rotation-apply", &apply) {
                action = Some(self.inputs());
            }
            let reset = ui.button(self.label("ui.resetRotation"));
            if self.track("rotation-reset", &reset) {
                action = Some([Some(0.); 3]);
            }
        });
        if let Some(angles) = action {
            self.rotate(angles);
        }
        ui.small(self.rotation_summary());
    }

    pub(super) fn rotation_summary(&self) -> String {
        let angle = |i: usize| {
            let value = self.request["rotation"][i].as_f64().unwrap_or(0.);
            format!("{} {value:.1}°", ["X", "Y", "Z"][i])
        };
        let angles = [0, 1, 2].map(angle).join(" / ");
        self.label("ui.rotationApplied")
            .replace("{angles}", &angles)
    }
}
