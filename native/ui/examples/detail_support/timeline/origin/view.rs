//! Observe committed sim-view and the renderer actually used for the live frame.
use super::{Player, Probe};
use oficina_parity::editor::assembly_region::Display;
use oficina_ui::simulation_inspector::ViewPicker;

impl Player {
    pub fn view_labels(&self) -> String {
        let display = self.assembly.as_ref().unwrap().display;
        let language = self.inspection.as_ref().unwrap().panel.lighting.language;
        format!(
            "{}\t{}",
            self.labels(),
            ViewPicker::label(language, display)
        )
    }
}

impl Probe {
    pub fn view_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let (Some(p), Some(draft), Some(frame)) =
            (self.player().or(slot), self.draft.as_ref(), self.panels)
        else {
            return vec![];
        };
        let Some(info) = &p.inspection else {
            return vec![];
        };
        let Some(model) = &info.model else {
            return vec![];
        };
        let cursor = p.scene.cursor.as_ref().unwrap();
        let Some(hit) = cursor.contact() else {
            return vec![];
        };
        let stock = p.scene.playback.material();
        let panel = &info.panel;
        let painted = info.painted == Some(Display::Model);
        let mut row = vec![
            cursor.time(),
            p.transport.clock.target(),
            f64::from(p.playing()),
            f64::from(cursor.paused()),
            f64::from(cursor.acknowledged()),
            cursor.index() as f64,
        ];
        row.extend(cursor.position());
        row.extend([
            f64::from(hit.collision),
            hit.fraction,
            hit.gap,
            stock.revision() as f64,
            stock.removed(),
            draft.project.revision as f64,
            (self.motion_edits + p.buttons.edits()) as f64,
            f64::from(draft.project.dirty),
            draft.calculation_version as f64,
        ]);
        row.extend(
            [
                info.state.paths,
                info.state.tool,
                info.state.transparent,
                p.legend.visible_planes(),
                p.assembly.as_ref().unwrap().display == Display::Model,
                painted,
                info.painted == Some(Display::Stock),
                info.rendered[0],
                info.rendered[1],
                info.rendered[2],
                panel.focused == 1,
                panel.focused == 1 && panel.ring,
                panel.view.focused,
                panel.view.focused,
            ]
            .map(f64::from),
        );
        row.extend(panel.scroll().map(f64::from));
        for bounds in [
            Some(frame.view),
            panel.view.rect,
            panel.boxes[2],
            panel.boxes[3],
        ] {
            row.extend(bounds.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }));
        }
        row.extend(p.buttons.projection());
        let camera = p.scene.overlays.as_ref().unwrap().view.camera().unwrap();
        for point in [
            cursor.position(),
            [0.; 3],
            [0.; 3],
            [1., 0., 0.],
            [0., 1., 0.],
            [0., 0., 1.],
        ] {
            row.extend(camera.project(point));
        }
        row.extend(model.counts().map(|n| n as f64));
        row.extend(
            if painted {
                model.projection().expect("STL uniforms")
            } else {
                [0.; 19]
            }
            .map(f64::from),
        );
        assert_eq!(row.len(), 97);
        row
    }
}
