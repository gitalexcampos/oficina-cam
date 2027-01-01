//! No file service. This host only ever accepts the before-state of the
//! synthetic face operation, without authorizing NC or simulation.
use oficina_parity::editor::draft::{DraftChanges, ProjectChanges};
use oficina_parity::render::path_preview::Preview;
#[cfg(feature = "inspector-time")]
use oficina_project_probe::face_host::Estimate;
use oficina_project_probe::{
    face_host::{Calculation, Failure},
    Example,
};
use oficina_ui::workspace::dimensions::{Display, Readout};
use oficina_ui::FacingEditor;

#[derive(Default)]
pub struct ResultState {
    pub state: &'static str,
    pub message: &'static str,
    pub document: Vec<u8>,
    // Session data, never embedded in the persisted operation.
    pub selected_id: Option<u64>,
    pub next_id: u64,
    pub included: bool,
    pub drawing: Option<Preview>,
    #[cfg(feature = "inspector-time")]
    pub estimate: Option<Estimate>,
}

pub struct Operation {
    #[cfg(feature = "inspector-save")]
    pub confirmed: Option<oficina_project_probe::Confirmed>,
    pub identity: oficina_ui::workspace::Identity,
    pub display: Display,
    dimensions: oficina_project_probe::dimensions::Dimensions,
    readout: Readout,
    pub(super) source: Example,
    computed: Option<Calculation>,
    pub result: ResultState,
    changed: bool,
    draft: DraftChanges,
    project: ProjectChanges,
}

fn reason(e: Failure) -> String {
    match e {
        Failure::OutsideFixture => "outside verified face operation".into(),
        Failure::Rejected(why) => why.into(),
    }
}

impl Operation {
    pub fn new(bytes: &[u8]) -> Result<Self, String> {
        let source = Example::from_before(bytes).map_err(|e| format!("{e:?}"))?;
        let metadata = source.identification().map_err(|e| format!("{e:?}"))?;
        if metadata.processor != "mach3" || metadata.units != "mm" {
            return Err("outside XYZ inspector".into());
        }
        let identity = oficina_ui::workspace::Identity {
            title: format!("{} · {}", metadata.project, metadata.model),
            name: metadata.model.to_owned(),
            units: metadata.units.to_owned(),
            processor: "Mach3".to_owned(),
        };
        let dimensions = source.xyz_dimensions().map_err(|e| format!("{e:?}"))?;
        Ok(Self {
            dimensions,
            display: Display::default(),
            readout: Readout::default(),
            source,
            identity,
            #[cfg(feature = "inspector-save")]
            confirmed: None,
            computed: None,
            result: ResultState::default(),
            changed: false,
            draft: DraftChanges::default(),
            project: ProjectChanges::default(),
        })
    }

    pub fn show_dimensions(&mut self, ui: &egui::Ui, tablet: bool, [x, y, w, h]: [f32; 4]) {
        let view = egui::Rect::from_min_size(egui::pos2(x, y), egui::vec2(w, h));
        self.display = self.readout.show(ui, view, tablet, self.dimensions);
    }

    pub fn closed(&self) -> bool {
        matches!(self.result.state, "ready" | "pending")
    }

    /// app.js save-operation in the admitted new-operation state.
    /// No concurrent worker, edit, fixture or rotation is present here.
    pub fn can_add(&self) -> bool {
        !self.closed() && (self.changed || self.computed.is_some())
    }

    pub fn changes(&self) -> ProjectChanges {
        self.project
    }

    pub fn invalidate(&mut self, editor: &FacingEditor) {
        self.computed = None;
        self.changed = self.draft.change(
            self.source.matches_cutting(editor.values()),
            &mut self.project,
        );
        self.result = ResultState::default();
    }

    #[cfg(feature = "inspector-time")]
    pub fn bar(&self) -> (String, String, Option<f64>) {
        use oficina_ui::operation_status::hours;
        if let Some(t) = self.result.estimate {
            return (
                self.result.message.into(),
                format!("Total: {}", hours(t.seconds)),
                Some(t.seconds),
            );
        }
        if self.result.state == "pending" {
            return (
                self.result.message.into(),
                "Total: aguardando cálculo · 1 pendente".into(),
                None,
            );
        }
        if self.result.state == "invalid" {
            return (self.result.message.into(), String::new(), None);
        }
        if let Some(calculated) = &self.computed {
            let t = calculated.estimate;
            return (format!("Percurso calculado: {} passes e {} pontos. Use Simular para conferir e adicione à sequência.",t.passes,t.points),
                format!("Operação atual: {}",hours(t.seconds)),Some(t.seconds));
        }
        (
            "Parâmetros alterados. Calcule novamente o percurso.".into(),
            String::new(),
            None,
        )
    }

    pub fn calculate(
        &mut self,
        editor: &FacingEditor,
        present: impl FnOnce(&Preview) -> Result<Vec<u8>, String>,
    ) -> Result<Vec<u8>, String> {
        // Reuse the opening command only before the first calculation, or
        // while its exact input is still active. Never widen the file gate.
        self.computed = None;
        self.result = ResultState::default();
        let d = diameter(editor)?;
        let initial = !self.changed && self.source.matches_cutting(editor.values());
        self.draft.calculate(&mut self.project);
        let calculation = if initial {
            self.source.calculate_initial()
        } else {
            self.source.calculate(d)
        }
        .map_err(|e| format!("Não foi possível calcular: Faceamento · {}", reason(e)))?;
        let bytes = present(&calculation.drawing)?;
        self.computed = Some(calculation);
        Ok(bytes)
    }

    pub fn add(
        &mut self,
        editor: &FacingEditor,
        canvas: &mut super::canvas::Canvas,
        ctx: &egui::Context,
        width: f32,
    ) -> Result<(), String> {
        let d = diameter(editor)?;
        self.commit(d, |drawing| canvas.expand(ctx, width, d, drawing))
    }

    fn commit(
        &mut self,
        d: f64,
        present: impl FnOnce(Option<&Preview>) -> Result<(), String>,
    ) -> Result<(), String> {
        if self.closed() {
            return Err("inspector already closed".into());
        }
        let (record, state, message) = if let Some(computed) = self.computed.as_ref() {
            (
                computed.confirm(),
                "ready",
                "Operação salva. Use Simular selecionadas para conferir.",
            )
        } else {
            match self.source.add_pending(d) {
                Ok(value) => {

                    (
                        value,
                        "pending",
                        "Operação salva. Use Recalcular operações abaixo da árvore para gerar o percurso.",
                    )
                }
                Err(Failure::Rejected(message)) if d.is_nan() => {
                    self.result = ResultState {
                        state: "invalid",
                        next_id:1,
                        message,
                        document: self.source.invalid_draft().map_err(|e| format!("{e:?}"))?,
                        ..Default::default()
                    };
                    return Ok(());
                }
                Err(e) => return Err(reason(e)),
            }
        };
        let document = record.bytes().map_err(|e| format!("{e:?}"))?;
        let (id, included) = record.operation_selection();
        present(self.computed.as_ref().map(|v| &v.drawing))?;
        self.project.mark();
        self.result = ResultState {
            selected_id: Some(id),
            included,
            next_id: id + 1,
            #[cfg(feature = "inspector-time")]
            estimate: self.computed.as_ref().map(|c| c.estimate),
            drawing: self.computed.take().map(|c| c.drawing),
            state,
            message,
            document,
        };
        #[cfg(feature = "inspector-save")]
        if state == "ready" && self.changed {
            self.confirmed = Some(record);
        }
        Ok(())
    }
}

fn diameter(editor: &FacingEditor) -> Result<f64, String> {
    let f = editor.values();
    if f.flutes != "2" || f.rpm != "15000" || f.feed != "1800" {
        return Err("unsupported change outside the diameter probe".into());
    }
    Ok(editor.diameter().number())
}

#[cfg(all(test, target_os = "windows"))]
mod tests {
    use super::*;
    use oficina_parity::cam::cutting::CuttingFields;

    #[test]
    fn initial_failed_preview_and_a_subsequent_edit_do_not_enable_the_initial_command() {
        let file = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../../artifacts/131/project-oracle/sample/classic-before.ofcam");
        let mut op = Operation::new(&std::fs::read(file).unwrap()).unwrap();
        let editor = FacingEditor::metric_face(CuttingFields {
            diameter: "4".into(),
            flutes: "2".into(),
            rpm: "15000".into(),
            feed: "1800".into(),
            ..Default::default()
        });
        assert!(!op.can_add());
        assert_eq!(
            op.calculate(&editor, |_| Err("projection".into())),
            Err("projection".into())
        );
        assert!(!op.can_add());
        op.calculate(&editor, |_| Ok(vec![1])).unwrap();
        assert!(op.can_add());
        op.invalidate(&editor);
        assert!(op.calculate(&editor, |_| panic!("edited 4")).is_err());
        assert!(op.computed.is_none());
        assert!(op.commit(4., |_| panic!("pending 4")).is_err());
    }

    #[test]
    fn failed_draw_cannot_confirm_and_failed_resize_does_not_consume_preview() {
        let file = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../../artifacts/131/project-oracle/sample/classic-before.ofcam");
        let mut op = Operation::new(&std::fs::read(file).unwrap()).unwrap();
        let editor = FacingEditor::metric_face(CuttingFields {
            diameter: "6.5".into(),
            flutes: "2".into(),
            rpm: "15000".into(),
            feed: "1800".into(),
            ..Default::default()
        });
        assert_eq!(
            op.calculate(&editor, |_| Err("projection".into())),
            Err("projection".into())
        );
        assert!(op.computed.is_none() && !op.closed());
        op.calculate(&editor, |_| Ok(vec![1])).unwrap();
        assert_eq!(
            op.commit(6.5, |_| Err("resize".into())),
            Err("resize".into())
        );
        assert!(op.computed.is_some() && !op.closed());
        op.commit(6.5, |_| Ok(())).unwrap();
        assert_eq!(op.result.drawing.as_ref().unwrap().segments.len(), 293);
        assert!(op.commit(6.5, |_| Ok(())).is_err());
    }
}
