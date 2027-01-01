//! reviewSTEPDrillingHeights in a fixed-stock assembly. One transient review
//! belongs to the current scene and draft. Nothing here starts a calculation.
use super::*;
use crate::operation_editor::StepDialog;
use oficina_parity::editor::commands::Ticket;
use oficina_project_probe::machining::editor::StepReview;

#[derive(Default)]
pub(super) struct Heights {
    session: Option<Ticket>,
    pending: Option<StepReview>,
    tip: String,
    applied: bool,
}

impl Heights {
    pub(super) fn reviewing(&self) -> bool {
        self.pending.is_some()
    }

    pub(super) fn tip(&self) -> &str {
        if self.pending.is_some() {
            &self.tip
        } else {
            ""
        }
    }
}

impl Assembly {
    pub(super) fn height_controls(&mut self, ui: &mut Ui, ids: &[Value]) {
        let p = &self.state["draft"]["parameters"];
        if !StepReview::available(p) {
            return;
        }
        let generation = *self.holes.generation.get_or_insert_with(next_generation);
        let action = ui
            .push_id(("step-height", generation), |ui| {
                ui.button(self.lang.text("Revisar alturas sugeridas"))
            })
            .inner;
        self.targets
            .insert("step-drill-heights".into(), action.rect.center());
        if p["limitBottomRef"] == "custom" {
            if let Some(z) = p["limitBottomOffset"].as_f64() {
                ui.label(format!(
                    "{} · {z}",
                    self.lang.text("Z final da ponta em G54 · mm")
                ));
            }
        }
        if action.clicked() {
            let session = Ticket::issue();
            let result = StepReview::for_assembly(&session, self.layout(), p, ids);
            self.holes.height = Heights::default();
            match result {
                Err(e) => self.holes.error = Some(e),
                Ok(review) => {
                    self.holes.error = None;
                    let value = review.tip();
                    self.holes.height = Heights {
                        session: Some(session),
                        pending: Some(review),
                        tip: if value == 0. {
                            "0".into()
                        } else {
                            value.to_string()
                        },
                        applied: false,
                    };
                }
            }
        }
        if self.holes.height.applied && self.holes.error.is_none() {
            ui.label(
                self.lang
                    .text("Alturas confirmadas. Confira a ferramenta e calcule a furação."),
            );
        }
    }

    pub(in crate::placement::assembly) fn height_dialog(&mut self, ui: &mut Ui) {
        let Some(review) = self.holes.height.pending.take() else {
            return;
        };
        let p = &self.state["draft"]["parameters"];
        let choice = StepDialog {
            lang: self.lang,
            review: &review,
            tip: &mut self.holes.height.tip,
            milling: p["operation"] != "drill" || p["tool"] == "flat",
            error: self.holes.error.as_deref(),
            targets: &mut self.targets,
        }
        .show(ui);
        match choice {
            Some(false) => {
                self.holes.error = None;
                self.holes.height = Heights::default();
                return;
            }
            Some(true) => {
                let Some(session) = self.holes.height.session.as_ref() else {
                    return;
                };
                let ids = self.center_targets().unwrap_or_default();
                match review.apply_assembly(session, self.layout(), p, &ids, &self.holes.height.tip)
                {
                    Ok(next) => {
                        // Both new references are explicit (stock-top and G54
                        // custom), so assemblyHeightParameters keeps them verbatim.
                        self.state["geometry"]["parameters"] = next.clone();
                        self.state["draft"]["parameters"] = next;
                        if let Some(result) = self.state["draft"].get_mut("result") {
                            *result = Value::Null;
                        }
                        self.holes.invalidate();
                        self.holes.height.applied = true;
                        return;
                    }
                    Err(e) => self.holes.error = Some(e),
                }
            }
            None => {}
        }
        self.holes.height.pending = Some(review);
    }
}
