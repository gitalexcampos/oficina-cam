//! Compact picker from tool-library.js. The host owns the live library.
//! Restoring a link and choosing a row never dispatch a command.
use super::*;
use oficina_project_probe::{machining::editor::ToolOption, tooling::Library};
use std::sync::{Arc, OnceLock};

const SELECT: &str = "operation-library-select";
const EMPTY: &str = "Selecione uma ferramenta";
const VERTICAL: &str = "Cabe ao operador usar uma fresa de topo reto com corte ao centro, compatível com o mergulho axial, fixar a peça e o miolo e conferir o avanço de mergulho.";
const DRILL: &str = "Cabe ao operador usar uma fresa de topo reto com corte ao centro, compatível com o mergulho axial, fixar a peça e conferir o avanço de furação.";

pub(super) fn factory() -> Arc<Library> {
    static FRESH: OnceLock<Arc<Library>> = OnceLock::new();
    FRESH
        .get_or_init(|| Arc::new(Library::factory().expect("validated bundled catalog")))
        .clone()
}

pub(super) struct Picker {
    pub(super) library: Arc<Library>,
    options: Vec<ToolOption>,
    selected: String,
    number: String,
    error: String,
    warning: String,
}

impl Picker {
    pub(super) fn new(editor: &Editor, library: Arc<Library>) -> Self {
        let mut picker = Self {
            library,
            options: vec![],
            selected: String::new(),
            number: String::new(),
            error: String::new(),
            warning: String::new(),
        };
        picker.restore(editor);
        picker
    }
    pub(super) fn restore(&mut self, editor: &Editor) {
        self.selected = editor.setting("libraryToolId").unwrap_or_default().into();
        self.error.clear();
        self.refresh(editor);
    }
    pub(super) fn refresh(&mut self, editor: &Editor) {
        self.options = editor.tool_options(&self.library);
        if let Some(number) = editor.tool_number() {
            self.number = number.to_string();
        }
        if self.choice().is_none() {
            self.selected.clear();
        }
    }
    fn choice(&self) -> Option<&ToolOption> {
        self.options.iter().find(|row| row.id() == self.selected)
    }
    fn note(&self, editor: &Editor) -> &'static str {
        match editor.setting("operation") {
            Some("profile2d") if editor.setting("profilePassMode") == Some("vertical") => VERTICAL,
            Some("drill")
                if editor.setup_available()
                    && matches!(editor.setting("drillCycle"), Some("simple" | "peck"))
                    && (editor.setting("tool") == Some("flat")
                        || self.choice().is_some_and(ToolOption::flat)) =>
            {
                DRILL
            }
            _ => "",
        }
    }
    pub(super) fn text<'a>(&'a self, editor: &'a Editor, key: &str) -> Option<&'a str> {
        editor.parameters()?;
        let lang = Language::from(editor.language());
        match key {
            SELECT => Some(&self.selected),
            "operation-library-message" => Some(&self.error),
            "operation-plunge-note" => Some(lang.text(self.note(editor))),
            "tool-number" => Some(&self.number),
            "tool-number-warning" => Some(&self.warning),
            "seat-example-note" => editor.seat_example_note().map(|s| lang.text(s)),
            "libraryToolId" | "tool" => Some(editor.setting(key).unwrap_or_default()),
            _ => {
                let id = key.strip_prefix("operation-library-option:")?;
                self.options
                    .iter()
                    .find(|row| row.id() == id)
                    .map(|row| row.label.as_str())
            }
        }
    }
}

impl OperationPanel {
    /// On storage notification, redisplay the new snapshot without applying it.
    pub fn refresh_library(&mut self, library: Arc<Library>) {
        self.picker.library = library;
        self.picker.refresh(&self.editor);
    }

    pub(super) fn tool_controls(&mut self, ui: &mut Ui, lang: Language) {
        let enabled = !self.editor.busy() && !self.step.reviewing();
        let mut apply = false;
        ui.horizontal_wrapped(|ui| {
            let label = ui.label(lang.text("Escolher da biblioteca"));
            let picker = &mut self.picker;
            let current = picker
                .choice()
                .map_or(lang.text(EMPTY), |t| t.label.as_str());
            let mut next = None;
            let combo = ui
                .add_enabled_ui(enabled, |ui| {
                    egui::ComboBox::from_id_salt(SELECT)
                        .height(420.)
                        .width(230.)
                        .truncate()
                        .selected_text(current)
                        .show_ui(ui, |ui| {
                            for (id, name) in std::iter::once(("", lang.text(EMPTY)))
                                .chain(picker.options.iter().map(|t| (t.id(), t.label.as_str())))
                            {
                                let response = ui.selectable_label(id == picker.selected, name);
                                if ui.is_rect_visible(response.rect) {
                                    self.targets
                                        .insert(format!("{SELECT}:{id}"), response.rect.center());
                                }
                                if response.clicked() {
                                    next = Some(id.to_owned());
                                }
                            }
                        })
                        .response
                        .labelled_by(label.id)
                })
                .inner;
            if enabled {
                self.targets.insert(SELECT.into(), combo.rect.center());
            }
            if let Some(id) = next {
                picker.selected = id;
                picker.error.clear();
            }
            let can_apply = enabled && picker.choice().is_some();
            apply = self.button(ui, "operation-library-use", "Aplicar ferramenta", can_apply);
        });
        if apply {
            if let Some(row) = self.picker.choice() {
                match self.editor.apply_tool(&self.picker.library, row) {
                    Err(error) => {
                        self.picker.error = format!(
                            "{} {}",
                            lang.text("Não foi possível aplicar:"),
                            lang.translated(&error)
                        );
                        self.picker.refresh(&self.editor);
                    }
                    Ok(()) => {
                        self.failure = None;
                        self.step = step::State::default();
                        self.picker.restore(&self.editor);
                        let old = std::mem::take(&mut self.fields);
                        self.reload();
                        for field in old.into_iter().filter(|f| !f.valid) {
                            if matches!(
                                field.key,
                                "feed" | "plunge" | "rpm" | "reach" | "shankDiameter"
                            ) || self.editor.setting("operation") == Some("tap")
                                && matches!(
                                    field.key,
                                    "pilotDiameter"
                                        | "tapLeadLength"
                                        | "threadPitch"
                                        | "drillPilotDepth"
                                )
                            {
                                continue;
                            }
                            if let Some(f) = self.fields.iter_mut().find(|f| f.key == field.key) {
                                *f = field;
                            }
                        }
                    }
                }
            }
        }
        if self.editor.has_setup_program() {
            ui.horizontal_wrapped(|ui| {
                let label = ui.label(lang.text("Ferramenta nº"));
                let response = ui.add_enabled(
                    enabled,
                    egui::TextEdit::singleline(&mut self.picker.number)
                        .id_salt("tool-number")
                        .desired_width(65.),
                ).labelled_by(label.id);
                if enabled {
                    self.targets.insert("tool-number".into(), response.rect.center());
                }
                if response.changed() {
                    self.failure = self.editor.type_tool_number(&self.picker.number).err();
                }
                if !self.editor.number_complete() {
                    ui.colored_label(ui.visuals().error_fg_color, lang.text("Número da ferramenta deve ser inteiro de 1 a 999."));
                }
            });
        }
        self.picker.warning = self.editor.tool_warning().unwrap_or_default();
        if !self.picker.warning.is_empty() {
            ui.colored_label(ui.visuals().warn_fg_color, &self.picker.warning);
        }
        let note = self.picker.note(&self.editor);
        if !note.is_empty() {
            ui.label(lang.text(note));
        }
        if !self.picker.error.is_empty() {
            ui.colored_label(ui.visuals().error_fg_color, &self.picker.error);
        }
    }
}
