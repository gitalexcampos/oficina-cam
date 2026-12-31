//! Real controls reused from the scene probes. The camera is the caller's.
//! Neither disclosure nor visibility of the limits changes material state.
use egui::{Pos2, Rect, Ui};
use oficina_parity::editor::view_preset::Preset;
use oficina_project_probe::dimensions::Dimensions;
use oficina_ui::{legend::Legend, view_buttons, workspace::dimensions::Readout};

#[derive(Default)]
pub(super) struct Controls {
    dimensions: Readout,
    legend: Legend,
    pub snapshot: Vec<f64>,
}
impl Controls {
    pub fn show_planes(&self) -> bool {
        self.legend.visible_planes()
    }
    pub fn show(&mut self, ui: &mut Ui, css: Rect, tablet: bool, size: [f64; 3]) -> Option<Preset> {
        // The single oriented instance and the assembly are the same size.
        let dimensions = self.dimensions.show(
            ui,
            css,
            tablet,
            Dimensions {
                model: size,
                stock: size,
            },
        );
        let legend = self.legend.show(ui, css, tablet);
        let camera = view_buttons::show(ui, css, tablet);
        let focus = if dimensions.button_focus {
            1
        } else if dimensions.group_focus {
            2
        } else if legend.focused {
            3
        } else if camera.focused > 0 {
            3 + camera.focused
        } else {
            0
        };
        let out = &mut self.snapshot;
        out.clear();
        out.extend([focus as f64, f64::from(self.legend.visible_planes())]);
        let fields = [
            dimensions.button,
            dimensions.group,
            legend.panel,
            legend.checkbox,
        ];
        for rect in fields.into_iter().chain(camera.rects.map(Some)) {
            out.extend(rect.map_or([-1.; 4], |r| {
                let Pos2 { x, y } = r.min;
                [x, y, r.width(), r.height()].map(f64::from)
            }));
        }
        camera.action
    }
}
