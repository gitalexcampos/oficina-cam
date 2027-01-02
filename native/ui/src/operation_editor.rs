//! One resolved operation. The host schedules the opaque work item and hands
//! the reply back to the same editor. No program export or machine controls.
use crate::localization::Language;
use egui::{Button, Pos2, Ui};
use oficina_project_probe::machining::editor::{Editor, Pending, Reply};
use std::collections::BTreeMap;
mod canvas;
pub(crate) use canvas::Canvas;
mod centers;
pub(crate) use centers::center_label;
#[cfg(test)]
mod labels;
mod origin;
mod edges;
mod mapped;
pub(crate) mod visible;
mod pitch;
mod tap_post;
mod stock_face;
mod stock_limits;
mod step;
pub(crate) use step::{step_label, StepDialog};
mod tools;
mod variants;

const ANGLE: &str = "profileRampAngle";
struct Field {
    key: &'static str,
    label: &'static str,
    text: String,
    tpi: Option<pitch::Pitch>,
    valid: bool,
}

pub struct OperationPanel {
    editor: Editor,
    canvas: Option<canvas::Canvas>,
    mapped: Option<mapped::Mapped>,
    edges: Option<edges::Edges>,
    fields: Vec<Field>,
    targets: BTreeMap<String, Pos2>,
    xy: [String; 2],
    centers: Vec<String>,
    step: step::State,
    face: stock_face::Face,
    picker: tools::Picker,
    failure: Option<String>,
}

impl OperationPanel {
    /// Resolve the active host catalog before opening the editor. This is a
    /// snapshot, never a command to import, seed, apply or write the library.
    pub fn open(
        mut request: oficina_project_probe::machining::Value,
        target: oficina_parity::editor::calculation::Target,
        id: Option<u64>,
        number: u64,
        language: oficina_parity::editor::preferences::Language,
    ) -> Result<Self, String> {
        const INVALID: &str = "INVALID_ARGUMENT";
        let raw = request.as_object_mut().ok_or(INVALID)?.shift_remove("editorLibrary");
        let library = match raw {
            Some(data) => {
                if !request["editorSetup"].is_object() || data.as_object().is_none_or(|m| m.len() != 3) {
                    return Err(INVALID.into());
                }
                let lib = oficina_project_probe::tooling::Library::open(
                    data["tools"].as_str().ok_or(INVALID)?,
                    data["presets"].as_str().ok_or(INVALID)?,
                    data["migrated"].as_str().ok_or(INVALID)?,
                ).map_err(|err| language.text(&err).to_owned())?;
                std::sync::Arc::new(lib)
            }
            None => tools::factory(),
        };
        let editor = Editor::open(request, target, id, number, language)?;
        Ok(Self::with_library(editor, library))
    }

    pub fn new(editor: Editor) -> Self {
        Self::with_library(editor, tools::factory())
    }

    pub fn with_library(
        editor: Editor,
        library: std::sync::Arc<oficina_project_probe::tooling::Library>,
    ) -> Self {
        let mut panel = Self {
            picker: tools::Picker::new(&editor, library),
            editor,
            canvas: None,
            mapped: None,
            edges: None,
            fields: vec![],
            targets: BTreeMap::new(),
            xy: Default::default(),
            centers: vec![],
            step: step::State::default(),
            face: stock_face::Face::default(),
            failure: None,
        };
        panel.reload();
        panel
    }

    fn reload(&mut self) {
        self.fields.clear();
        let stock_face = self.editor.stock_face();
        let profile = self.editor.setting("operation") == Some("profile2d");
        let mode = self.editor.setting("profilePassMode");
        let continuous = profile && mode == Some("continuous");
        let ramp = continuous
            && matches!(
                self.editor.setting("tool"),
                Some("flat" | "bull" | "tapered-flat")
            )
            && self.editor.setting("areaMode") != Some("model-lines");
        for (key, label) in [
            (ANGLE, "Ângulo da rampa · °"),
            ("parallelAngle", "Ângulo dos passes · °"),
            ("profileRampStep", "Descida máxima por volta · mm"),
            ("profileRampFeed", "Avanço da rampa · mm/min"),
            ("profileFinishTurns", "Voltas de acabamento"),
            ("limitTopOffset", "Deslocamento · mm"),
            ("limitBottomOffset", "Deslocamento · mm"),
            ("faceMarginX", "Margem externa X · mm"),
            ("faceMarginY", "Margem externa Y · mm"),
            ("faceExtension", "Extensão além da fresa · mm"),
            ("faceExtraPasses", "Passagens extras abaixo do topo"),
            ("safe", "Altura de segurança · mm"),
            ("depth", "Camada máxima · mm"),
            ("step", "Passo lateral · mm"),
            ("feed", "Avanço · mm/min"),
            ("plunge", "Mergulho · mm/min"),
            ("rpm", "Rotação · rpm"),
            ("reach", "Comprimento livre · mm"),
            ("shankDiameter", "Ø haste · mm"),
            ("marginX", "Margem X · mm"),
            ("marginY", "Margem Y · mm"),
            ("top", "Margem superior · mm"),
            ("bottomMargin", "Margem inferior · mm"),
            ("originX", "Zero X no modelo · mm"),
            ("originY", "Zero Y no modelo · mm"),
            ("originZValue", "Zero Z no modelo · mm"),
        ]
        .into_iter()
        .chain(self.editor.cycle_fields())
        {
            let op = self.editor.setting("operation");
            let mounting = matches!(key, "reach" | "shankDiameter");
            if mounting && op != Some("face") {
                continue;
            }
            if !stock_face && stock_face::number(key) {
                continue;
            }
            let mut label = if stock_face && key == "depth" { "Descida máxima por camada · mm" } else { label };
            if self.editor.has_centers() {
                if matches!(op, Some("tap" | "thread" | "drill")) && matches!(key, "step" | "depth")
                    || op == Some("screwSeat")
                        && self.editor.setting("seatType") == Some("countersink")
                        && key == "step"
                    || (op == Some("tap") || self.editor.drilling_controls()) && key == "plunge"
                {
                    continue;
                }
                label = match (op, key) {
                    (Some("drill"), "feed") => "Avanço de furação · mm/min",
                    (Some("tap"), "feed") => "Avanço sincronizado · mm/min",
                    (Some("bore"), "depth")
                        if self.editor.setting("boreMode") == Some("helical") =>
                    {
                        "Descida por volta · mm"
                    }
                    (Some("bore" | "screwSeat"), "depth") => "Passo vertical · mm",
                    _ => label,
                };
            }
            if matches!(
                key,
                "marginX"
                    | "marginY"
                    | "top"
                    | "bottomMargin"
                    | "originX"
                    | "originY"
                    | "originZValue"
            ) && !self.editor.setup_available()
            {
                continue;
            }
            if matches!(key, "originX" | "originY")
                && self.editor.setting("originRef") != Some("custom")
                || key == "originZValue" && self.editor.setting("originZ") != Some("custom")
            {
                continue;
            }
            let mut value = if key == "parallelAngle" {
                self.editor.stock_pass_angle()
            } else {
                self.editor.field(key)
            };
            if !ramp
                && matches!(
                    key,
                    "profileRampStep" | "profileRampFeed" | "profileFinishTurns"
                )
            {
                continue;
            }
            if key == ANGLE {
                if !profile
                    || !matches!(
                        mode,
                        Some("multiple" | "vertical" | "single" | "continuous")
                    )
                {
                    continue;
                }
                if continuous {
                    label = "Ângulo máximo da rampa · °";
                }
                if mode == Some("vertical") {
                    value = Some(90.)
                }
            }
            if profile
                && ((key == "step" && self.editor.field("profileWidth").unwrap_or(0.) <= 0.)
                    || (key == "depth" && !matches!(mode, Some("multiple" | "vertical"))))
            {
                continue;
            }
            if value.is_some()
                || mounting
                    && self
                        .editor
                        .parameters()
                        .is_some_and(|p| p.get(key).is_some())
                || (self.editor.plain_origin_available()
                    && matches!(key, "originX" | "originY" | "originZValue"))
                || self.editor.awaiting_measurement(key)
                || (profile && key == "plunge" && mode == Some("vertical"))
            {
                self.fields.push(Field {
                    key,
                    label,
                    text: value.map(|v| v.to_string()).unwrap_or_default(),
                    tpi: pitch::Pitch::new(key, value),
                    valid: value.is_some(),
                });
            }
        }
    }
    pub fn editor(&self) -> &Editor {
        &self.editor
    }
    pub fn target(&self, key: &str) -> Option<Pos2> {
        self.targets.get(key).copied()
    }
    pub fn text(&self, key: &str) -> Option<&str> {
        if matches!(key, "chamferAutoSide" | "chamferLineSide") {
            return self.chamfer_text(key);
        }
        if key == "operation-error" {
            return Some(Language::from(self.editor.language()).translated(self.failure()?));
        }
        if key == "cad-summary" { return self.mapped_label(); }
        if matches!(key, "face-summary" | "faceMultiPass" | "direction" | "facePattern"
            | "limits-summary" | "limitTopRef" | "limitBottomRef") {
            return self.face_text(key);
        }
        if key == "post-processor" {
            self.editor.tapping_posts()?;
            return self.editor.setup_post();
        }
        if let Some(value) = self.picker.text(&self.editor, key) {
            return Some(value);
        }
        if matches!(key, "originRef" | "originZ" | "originAxis" | "originPoint") {
            return self.origin_text(key);
        }
        if matches!(
            key,
            "tapKind"
                | "drillCycle"
                | "drillDwellUnit"
                | "boreMode"
                | "millDirection"
                | "seatSize"
                | "seatType"
                | "threadStandard"
                | "threadSize"
                | "threadSide"
                | "threadHand"
        ) {
            return self.editor.setting(key);
        }
        match key {
            "step-drill-tip" | "limitBottomOffset" if !self.editor.stock_face() => return self.step.text(key),
            "drill-x" => return Some(&self.xy[0]),
            "drill-y" => return Some(&self.xy[1]),
            "pilot" => {
                return self
                    .editor
                    .pilot_confirmation()
                    .map(|(_, v)| if v { "true" } else { "false" })
            }
            _ => (),
        }
        if let Some(i) = key.strip_prefix("center-") {
            return self
                .centers
                .get(i.parse::<usize>().ok()?)
                .map(String::as_str);
        }
        if let Some(key) = key.strip_suffix("-tpi") {
            let field = self.fields.iter().find(|f| f.key == key)?;
            return Some(&field.tpi.as_ref()?.text);
        }
        self.fields
            .iter()
            .find(|f| f.key == key)
            .map(|f| f.text.as_str())
    }
    pub fn failure(&self) -> Option<&str> {
        self.failure.as_deref().or_else(|| self.editor.origin_issue())
    }

    pub fn receive(&mut self, reply: Reply) {
        match self.editor.finish(reply) {
            Err(e) if e == "REQUEST_EXPIRED" => {}
            result => {
                self.failure = result.err();
            }
        }
    }
    fn button(
        &mut self,
        ui: &mut Ui,
        id: &'static str,
        label: &'static str,
        enabled: bool,
    ) -> bool {
        let lang = Language::from(self.editor.language());
        let r = ui.add_enabled(enabled, Button::new(lang.text(label)));
        if r.enabled() {
            self.targets.insert(id.into(), r.rect.center());
        }
        r.clicked()
    }
    fn update(&mut self, index: usize) {
        let field = &mut self.fields[index];
        let key = field.key;
        let number = field
            .text
            .trim()
            .parse::<f64>()
            .ok()
            .filter(|v| v.is_finite());
        let was_vertical = self.editor.setting("profilePassMode") == Some("vertical");
        let centers = self.editor.has_centers();
        let op = self.editor.setting("operation");
        let tapping = centers && op == Some("tap");
        let cycle = centers
            && (self.editor.cycle_fields().iter().any(|(k, _)| key == *k)
                || tapping && key == "rpm"
                || self.editor.drilling_controls() && matches!(key, "feed" | "rpm")
                || op == Some("screwSeat") && matches!(key, "step" | "depth"));
        let reset_pilot = centers
            && (key == "top" && op != Some("drill")
                || key == "originZValue" && matches!(op, Some("bore" | "thread" | "screwSeat")));
        let mut result = match number {
            _ if cycle => self.editor.edit_cycle(key, number),
            None => self.editor.incomplete(key),
            Some(n) if self.editor.stock_face() && stock_face::number(key) =>
                self.editor.change_face_setting(key, n.into()),
            Some(angle) if key == ANGLE => self.editor.contour_angle(angle),
            Some(n) => self.editor.set_number(key, n),
        };
        if result.is_ok() && reset_pilot && self.editor.pilot_confirmation().is_some_and(|(_, v)| v)
        {
            result = self.editor.set_pilot_confirmation(false);
        }
        field.valid = result.is_ok() && number.is_some();
        self.failure = result.err();
        if tapping && matches!(key, "rpm" | "threadPitch") {
            if key == "threadPitch" {
                for f in self
                    .fields
                    .iter_mut()
                    .filter(|f| matches!(f.key, "pilotDiameter" | "tapLeadLength"))
                {
                    f.text.clear();
                    f.valid = false;
                }
            }
            let speed = self.editor.field("feed");
            if let Some(feed) = self.fields.iter_mut().find(|f| f.key == "feed") {
                feed.text = speed.map(|v| v.to_string()).unwrap_or_default();
                feed.valid = speed.is_some();
            }
        }
        if !was_vertical && self.editor.setting("profilePassMode") == Some("vertical") {
            if let Some(feed) = self.fields.iter_mut().find(|f| f.key == "plunge") {
                feed.text.clear();
                feed.valid = false;
            }
        }
    }

    pub fn ui(&mut self, ui: &mut Ui) -> Option<Pending> {
        self.targets.clear();
        self.centers.clear();
        let lang = Language::from(self.editor.language());
        if self.edges.is_some() && self.editor.edge_area() {
            return ui.columns(2, |cols| {
                self.edge_controls(&mut cols[0], lang);
                let job = self.form(&mut cols[0], lang);
                if job.is_none() {
                    if let Err(error) = self.edge_canvas(&mut cols[1], lang) {
                        self.failure = Some(error);
                    }
                }
                job
            });
        }
        if self.mapped.is_some() && self.editor.mapped_area() {
            return ui.columns(2, |cols| {
                self.mapped_controls(&mut cols[0]);
                let job = self.form(&mut cols[0], lang);
                if job.is_none() {
                    if let Err(error) = self.mapped_canvas(&mut cols[1], lang) {
                        self.failure = Some(error);
                    }
                }
                job
            });
        }
        if self.canvas.is_some() && self.editor.step_available() {
            return ui.columns(2, |cols| {
                let job = self.form(&mut cols[0], lang);
                if job.is_none() && self.editor.step_available() {
                    if let Err(error) = self.canvas_ui(&mut cols[1], lang) {
                        if self.failure.as_deref() != Some(&error) {
                            self.failure = Some(error);
                            cols[1].ctx().request_repaint();
                        }
                    }
                }
                job
            });
        }
        self.form(ui, lang)
    }

    fn form(&mut self, ui: &mut Ui, lang: Language) -> Option<Pending> {
        ui.heading(self.editor.family_label());
        let draft = self.editor.parameters().is_some();
        if draft {
            if self.editor.setting("operation") != Some("photo") {
                self.tool_controls(ui, lang);
            }
            self.tapping_post_control(ui, lang);
            if self.editor.plain_origin_available() {
                self.origin_controls(ui, lang);
            }
            if self.editor.has_centers() {
                self.variant_controls(ui, lang);
            }
            let stock_face = self.editor.stock_face();
            if stock_face {
                self.face_choices(ui, lang);
                self.stock_limits(ui, lang);
            }
            if self.editor.setting("operation") == Some("thread") || self.editor.step_available()
                || (stock_face && (ui.available_height() < 510. || ui.available_width() < 980.)) {
                // The pitch and cutter fields can put Save below a short
                // viewport. Keep room for feedback and the existing actions.
                let row = ui.spacing().interact_size.y + ui.spacing().item_spacing.y;
                egui::ScrollArea::vertical()
                    .id_salt("thread-parameters")
                    .max_height((ui.available_height() - (if stock_face { 9. } else { 5. }) * row).max(row))
                    .show(ui, |ui| self.parameters_ui(ui, lang));
            } else {
                self.parameters_ui(ui, lang);
            }
            if stock_face {
                self.face_summary(ui, lang);
            }
        }
        if self.step.reviewing() {
            self.step_dialog(ui, lang);
            return None;
        }
        self.actions(ui, lang, draft)
    }

    fn parameters_ui(&mut self, ui: &mut Ui, lang: Language) {
        let face = self.editor.stock_face();
        let top_only = face && !self.face_multi();
        let wide = face && ui.available_width() >= 980.;
        let mut half = false;
        egui::Grid::new("operation-parameters")
            .num_columns(if wide { 4 } else { 2 })
            .show(ui, |ui| {
                for i in 0..self.fields.len() {
                    let field = &mut self.fields[i];
                    if self.editor.hidden_pilot(field.key)
                        || (face && matches!(field.key, "limitTopOffset" | "limitBottomOffset"))
                        || (top_only && matches!(field.key, "depth" | "faceExtraPasses")) {
                        continue;
                    }
                    let label = ui.label(lang.text(field.label));
                    if field.tpi.is_some() {
                        if self.pitch_controls(i, ui, lang, label.id) {
                            self.update(i);
                        }
                        ui.end_row();
                        continue;
                    }
                    if field.key == "feed" && self.editor.setting("operation") == Some("tap")
                        || self.editor.locked_size(field.key)
                    {
                        ui.label(&field.text);
                        ui.end_row();
                        continue;
                    }
                    let response = ui
                        .add(
                            egui::TextEdit::singleline(&mut field.text)
                                .id_salt(field.key)
                                .desired_width(110.),
                        )
                        .labelled_by(label.id);
                    self.targets
                        .insert(field.key.into(), response.rect.center());
                    if response.changed() {
                        self.update(i);
                    }
                    half = wide && !half;
                    if !half {
                        ui.end_row();
                    }
                }
            });
        if self.editor.has_centers() {
            self.centers_ui(ui, lang);
        }
    }

    fn actions(&mut self, ui: &mut Ui, lang: Language, draft: bool) -> Option<Pending> {
        if self.editor.busy() {
            if self.button(ui, "cancel", "Cancelar", true) {
                self.editor.cancel();
            }
            return None;
        }
        if let Some(error) = self.text("operation-error") {
            let label = ui.colored_label(ui.visuals().error_fg_color, error);
            if ui.is_rect_visible(label.rect) {
                self.targets.insert("operation-error".into(), label.rect.center());
            }
        }
        let valid = self.editor.number_complete() && self
            .fields
            .iter()
            .all(|f| f.valid || self.editor.hidden_pilot(f.key));
        if valid {
            if let Some((n, m)) = self.editor.counts() {
                ui.label(lang.calculated_status(n as u32, m as u32));
            }
        }
        if draft {
            if self.button(ui, "calculate", "Calcular percurso →", valid) {
                self.failure = None;
                match self.editor.begin() {
                    Ok(job) => return Some(job),
                    Err(e) => self.failure = Some(e),
                }
            }
            let label = if self.editor.editing_id().is_some() {
                "✓ Atualizar operação"
            } else {
                "+ Adicionar operação"
            };
            if self.button(ui, "save", label, valid && self.editor.preview().is_some()) {
                self.failure = self.editor.commit().err();
            }
        } else if self.button(ui, "edit", "Editar", true) {
            self.failure = self.editor.edit().err();
            if self.failure.is_none() {
                self.picker.restore(&self.editor);
                self.reload();
            }
        }
        None
    }
}
