//! Status of the isolated XYZ draft. Counts come from complete calculated
//! paths, never from the compressed preview or a rendered status message.
use super::{returned::Editor, Probe};
use egui::{Rect, Ui};
use oficina_ui::operation_status;

#[derive(Default)]
pub(super) struct Status {
    counts: Option<(u32, u32)>,
    pub area: Option<Rect>,
    pub message: String,
    pub kind: u8,
}

impl Probe {
    pub fn reserve_status(&mut self) {
        self.status = Some(Default::default());
    }

    pub fn enable_status(&mut self, passes: u32, vertices: u32) {
        assert!(passes > 0 && vertices >= passes);
        self.status.as_mut().expect("footer area").counts = Some((passes, vertices));
    }
}

impl Status {
    pub fn show(&mut self, ui: &mut Ui, editor: &Editor) {
        let Some((passes, vertices)) = self.counts else {
            return;
        };
        let language = editor.language;
        let mut total = String::new();
        if let Some(result) = editor.reopen.as_ref() {
            self.kind = 0;
            self.message = language.calculated_status(passes, vertices);
            total = format!(
                "{}: {}",
                language.text("Operação atual"),
                operation_status::hours(result.duration())
            );
        } else if let Some(empty) = editor.empty.as_ref() {
            if empty.refused {
                self.kind = 2;
                self.message = language
                    .text("Calcule uma operação ou adicione operações à sequência.")
                    .into();
            } else {
                self.kind = 1;
                self.message = language
                    .text(if empty.top {
                        "Zero definido na vista 3D: topo do bloco. Calcule novamente o percurso."
                    } else {
                        "Zero definido na vista 3D: base do bloco. Calcule novamente o percurso."
                    })
                    .into();
            }
        } else {
            return;
        }
        self.area = Some(operation_status::show_bounds(
            ui,
            editor.tablet,
            &self.message,
            &total,
        ));
    }
}
