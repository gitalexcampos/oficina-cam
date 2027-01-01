//! Classic inspector observations in the same coordinates as the scene.
use super::{Player, Probe};
use oficina_parity::editor::assembly_region::Display;
use oficina_ui::simulation_inspector::ViewPicker;

impl Player {
    pub fn classic_labels(&self) -> String {
        let display = self.assembly.as_ref().unwrap().display;
        let language = self.inspection.as_ref().unwrap().panel.lighting.language;
        format!(
            "{}\t{}",
            self.end_labels(),
            ViewPicker::label(language, display)
        )
    }
}
impl Probe {
    pub fn classic_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let mut row = self.end_metrics(slot);
        let (Some(frame), Some(p)) = (self.panels, self.player().or(slot)) else {
            return vec![];
        };
        if row.is_empty() || p.values.len() < 32 {
            return vec![];
        }
        let info = p.inspection.as_ref().unwrap();
        let panel = &info.panel;
        row.extend(
            [
                panel.open,
                p.assembly.as_ref().unwrap().display == Display::Model,
                info.painted == Some(Display::Model),
            ]
            .map(f64::from),
        );
        row.extend(info.rendered.map(f64::from));
        row.push(f64::from(panel.focused));
        row.extend([panel.ring, panel.view.focused, panel.view.focused].map(f64::from));
        for rect in [
            Some(frame.view),
            panel.boxes[0],
            panel.boxes[2],
            panel.boxes[3],
            panel.view.rect,
            panel.holder[0],
            panel.holder[1],
            panel.material.rect,
            panel.boxes[4],
            panel.lighting.boxes[0],
            panel.lighting.boxes[1],
            panel.lighting.boxes[2],
            panel.boxes[5],
            panel.boxes[6],
            panel.end.selected,
        ] {
            row.extend(rect.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }));
        }
        // TimelineResponse::boxes[0] is the panel and [7] the progress range.
        row.extend_from_slice(&p.values[..4]);
        row.extend_from_slice(&p.values[28..32]);
        row.extend_from_slice(&p.play_boxes()[..4]);
        assert_eq!(row.len(), 170);
        row
    }
}
