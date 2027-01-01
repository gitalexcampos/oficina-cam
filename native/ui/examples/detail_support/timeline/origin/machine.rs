//! Camera envelope, controls and raw host vertices. Only observations leave here.
use super::{Player, Probe};

impl Player {
    pub fn machine_labels(&self) -> String {
        let panel = &self.inspection.as_ref().unwrap().panel;
        format!(
            "{}\t{}\t{}",
            self.classic_labels(),
            panel.machine.label,
            panel.machine.notice
        )
    }
    pub fn machine_draws(&self) -> Vec<f64> {
        use oficina_parity::editor::assembly_region::Display;
        let info = self.inspection.as_ref().unwrap();
        match info.painted.expect("published machine surface") {
            Display::Stock => self.scene.layer.machine_draws(),
            Display::Model => info.model.as_ref().unwrap().machine_draws(),
        }
    }
    pub fn machine_vertices(&self, tool: bool) -> Vec<u8> {
        let r = self
            .inspection
            .as_ref()
            .unwrap()
            .router
            .as_ref()
            .expect("active machine view");
        let mesh = if tool { &r.tool } else { &r.frame };
        mesh.vertices.iter().flat_map(|v| v.to_le_bytes()).collect()
    }
}
impl Probe {
    pub fn machine_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let mut row = self.classic_metrics(slot);
        if row.is_empty() {
            return row;
        }
        let p = self.player().or(slot).unwrap();
        let info = p.inspection.as_ref().unwrap();
        let view = &p.scene.overlays.as_ref().unwrap().view;
        let ctl = &info.panel.machine;
        row.extend(
            [
                ctl.checked,
                info.drawn_machine,
                p.scene.layer.guides_visible(),
                info.router.is_some(),
            ]
            .map(f64::from),
        );
        for r in ctl
            .rects
            .into_iter()
            .chain([Some(p.buttons.display_boxes()[0])])
        {
            row.extend(r.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }))
        }
        if let Some(corners) = view.machine_bounds {
            let camera = view.camera().unwrap();
            for pt in corners {
                row.extend(camera.project(pt))
            }
        } else {
            row.extend([-1.; 24])
        }
        assert_eq!(row.len(), 214);
        row
    }
}
