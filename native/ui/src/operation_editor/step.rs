//! app.js STEP detection, manual candidate toggles and explicit tip review.
use super::*;
use centers::fixed;
use oficina_project_probe::machining::editor::{StepList, StepReview};

pub(crate) fn step_label(
    lang: Language,
    kind: &'static str,
    diameter: f64,
    work: [f64; 3],
    depth: Option<f64>,
) -> String {
    let [x, y, z] = work.map(fixed);
    let depth = depth
        .map(|d| format!(" · {} mm", fixed(d)))
        .unwrap_or_default();
    let kind = lang.text(kind);
    format!("{kind} · Ø{} mm · X{x} Y{y} Z{z}{depth}", fixed(diameter))
}

#[derive(Default)]
pub(super) struct State {
    expanded: bool,
    list: Option<StepList>,
    review: Option<StepReview>,
    tip: String,
    bottom: Option<String>,
    applied: Option<u64>,
}
impl State {
    pub(super) fn reviewing(&self) -> bool {
        self.review.is_some()
    }
    pub(super) fn text(&self, key: &str) -> Option<&str> {
        match key {
            "step-drill-tip" if self.reviewing() => Some(&self.tip),
            "limitBottomOffset" => self.bottom.as_deref(),
            _ => None,
        }
    }
}
impl OperationPanel {
    pub(super) fn step_controls(&mut self, ui: &mut Ui, lang: Language) {
        let r = ui.selectable_label(self.step.expanded, lang.text("Detectar furos no STEP"));
        self.targets
            .insert("step-drill-detection".into(), r.rect.center());
        if r.clicked() {
            self.step.expanded = !self.step.expanded;
            self.step.list = None;
            self.step.applied = None;
        }
        if self.step.expanded {
            self.step_candidates(ui, lang);
        }
        self.step.bottom = self
            .editor
            .field("limitBottomOffset")
            .map(|v| v.to_string());
        if self.editor.step_heights_available() {
            ui.horizontal_wrapped(|ui| {
                let valid = self
                    .fields
                    .iter()
                    .all(|f| f.valid || self.editor.hidden_pilot(f.key));
                if self.button(
                    ui,
                    "step-drill-heights",
                    "Revisar alturas sugeridas",
                    valid && !self.editor.busy(),
                ) {
                    self.step.applied = None;
                    match self.editor.review_step() {
                        Err(error) => self.failure = Some(error),
                        Ok(review) => {
                            let value = review.tip();
                            self.step.tip = if value == 0. {
                                "0".into()
                            } else {
                                value.to_string()
                            };
                            self.step.review = Some(review);
                            self.failure = None;
                        }
                    }
                }
                if self.editor.setting("limitBottomRef") == Some("custom") {
                    if let Some(z) = &self.step.bottom {
                        ui.label(format!(
                            "{} · {z}",
                            lang.text("Z final da ponta em G54 · mm")
                        ));
                    }
                }
            });
            if self.step.applied == Some(self.editor.step_revision()) && self.failure.is_none() {
                ui.label(
                    lang.text("Alturas confirmadas. Confira a ferramenta e calcule a furação."),
                );
            }
        }
    }

    fn step_candidates(&mut self, ui: &mut Ui, lang: Language) {
        if !self
            .step
            .list
            .as_ref()
            .is_some_and(|list| list.current(&self.editor))
        {
            match self.editor.step_list() {
                Ok(list) => self.step.list = Some(list),
                Err(error) => {
                    self.step.list = None;
                    ui.colored_label(ui.visuals().error_fg_color, lang.translated(&error));
                    return;
                }
            }
        }
        let Some(list) = self.step.list.as_ref() else {
            return;
        };
        if list.rows().is_empty() {
            ui.label(lang.text(concat!(
                "Nenhum furo cilíndrico identificado neste STEP. ",
                "Você pode selecionar círculos ou inserir centros XY."
            )));
            return;
        }
        if list.truncated {
            ui.label(lang.text("A lista mostra apenas os primeiros 1000 furos."));
        }
        let mut toggle = None;
        egui::ScrollArea::vertical()
            .id_salt("step-drill-list")
            .max_height(124.)
            .show(ui, |ui| {
                for (i, row) in list.rows().iter().enumerate() {
                    let text = step_label(lang, row.kind, row.diameter, row.work, row.depth);
                    ui.push_id(i, |ui| {
                        ui.horizontal_wrapped(|ui| {
                            ui.label(text);
                            let label = if row.selected {
                                "Remover"
                            } else {
                                "Selecionar"
                            };
                            let r = ui.add(Button::new(lang.text(label)).selected(row.selected));
                            if ui.is_rect_visible(r.rect) {
                                self.targets
                                    .insert(format!("step-hole-{i}"), r.rect.center());
                            }
                            if r.clicked() {
                                toggle = Some(i);
                            }
                        });
                    });
                }
            });
        if let Some(index) = toggle {
            self.failure = self.editor.toggle_step(list, index).err();
            self.step.applied = None;
        }
    }

    pub(super) fn step_dialog(&mut self, ui: &mut Ui, lang: Language) {
        let Some(review) = self.step.review.take() else {
            return;
        };
        let action = StepDialog {
            lang,
            review: &review,
            tip: &mut self.step.tip,
            milling: self.editor.setting("operation") != Some("drill")
                || self.editor.setting("tool") == Some("flat"),
            error: self.failure.as_deref(),
            targets: &mut self.targets,
        }
        .show(ui);
        if action == Some(false) {
            self.failure = None;
            return;
        }
        if action == Some(true) {
            self.failure = self.editor.apply_step(&review, &self.step.tip).err();
            if self.failure.is_none() {
                self.step.applied = Some(self.editor.step_revision());
                return;
            }
        }
        self.step.review = Some(review);
    }
}

pub(crate) struct StepDialog<'a> {
    pub lang: Language,
    pub review: &'a StepReview,
    pub tip: &'a mut String,
    pub milling: bool,
    pub error: Option<&'a str>,
    pub targets: &'a mut BTreeMap<String, Pos2>,
}

impl StepDialog<'_> {
    /// None keeps the modal open. An explicit choice applies or cancels it.
    pub fn show(self, ui: &mut Ui) -> Option<bool> {
        let Self {
            lang,
            review,
            tip,
            milling,
            error,
            targets,
        } = self;
        let mut cancel = false;
        let mut apply = false;
        let id = ui.scope_id().with("step-drill-confirm");
        let dialog = egui::Modal::new(id).show(ui.ctx(), |ui| {
            ui.set_width(420_f32.min(ui.ctx().content_rect().width()-48.).max(180.));
            ui.heading(lang.text("Confirmar alturas da furação"));
            let suggestion=review.suggestion();
            let value=|key: &str| fixed(suggestion[key].as_f64().unwrap());
            let through=suggestion["type"]=="through";
            let kind=lang.text(if through {"Furo passante"}else{"Furo cego"});
            ui.strong(format!("{kind} · Ø{} mm",value("diameter")));
            let entry=lang.text("Entrada e fim do furo no CAD");
            let cycle=lang.text("Topo do ciclo");
            ui.label(format!("{entry} · G54 Z{} → Z{} · {} mm",value("entryZ"),value("bottomZ"),value("depth")));
            ui.label(format!("{cycle} · G54 Z{}",value("travelTop")));
            let note=if milling {
                concat!("Confira o limite da ponta da fresa e a folga no fundo. ",
                    "A altura do CAD não confirma a preparação do material.")
            } else if through {
                concat!("Confirme o Z da ponta e a folga abaixo da peça. ",
                    "A sugestão termina na saída geométrica, sem acrescentar o comprimento da ponta.")
            } else {
                "Confirme o Z da ponta. Para fundo plano, atingir o fundo com a ponta deixa o cone acima desse plano."
            };
            ui.label(lang.text(note));
            let label=ui.label(lang.text("Z final da ponta em G54 · mm"));
            let field=egui::TextEdit::singleline(tip).id_salt("step-drill-tip").desired_width(116.);
            let r=ui.add(field).labelled_by(label.id);
            targets.insert("step-drill-tip".into(),r.rect.center());
            let enter=r.lost_focus() && ui.input(|i|i.key_pressed(egui::Key::Enter));
            if let Some(error)=error {
                ui.colored_label(ui.visuals().error_fg_color, lang.translated(error));
            }
            ui.horizontal_wrapped(|ui|{
                let c=ui.button(lang.text("Cancelar"));
                targets.insert("step-drill-cancel".into(),c.rect.center());
                cancel=c.clicked();
                let valid=tip.trim().parse::<f64>().is_ok_and(f64::is_finite);
                let a=ui.add_enabled(valid,Button::new(lang.text("Aplicar alturas")));
                if a.enabled() {
                    targets.insert("step-drill-apply".into(),a.rect.center());
                }
                apply=a.clicked() || valid && enter;
            });
        });
        if cancel || dialog.should_close() {
            Some(false)
        } else {
            apply.then_some(true)
        }
    }
}
