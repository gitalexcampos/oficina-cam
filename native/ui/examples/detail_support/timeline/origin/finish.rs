//! Post-frame observations of the real inspector. No expected values in the player.
use super::{Player, Probe};
use oficina_parity::cam::whole_grid::Quality;

impl Player {
    pub fn end_labels(&self) -> String {
        format!(
            "{}\t{}",
            self.finish_labels(),
            self.inspection.as_ref().unwrap().panel.end.note
        )
    }

    pub fn finish_labels(&self) -> String {
        format!(
            "{}\t{}",
            self.labels(),
            self.inspection.as_ref().unwrap().panel.finish.description
        )
    }
}

impl Probe {
    pub fn finish_resume_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let (Some(p), Some(draft)) = (slot, self.draft.as_ref()) else {
            return vec![];
        };
        let mut row = p.playback_metrics();
        row.push(f64::from(p.scene.cursor.as_ref().unwrap().acknowledged()));
        row.extend_from_slice(&p.play_boxes()[..4]);
        row.extend([
            draft.project.revision as f64,
            (self.motion_edits + p.buttons.edits()) as f64,
            draft.calculation_version as f64,
        ]);
        row.extend(p.scene.playback.grid().cells.map(|n| n as f64));
        row
    }

    pub fn end_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let mut row = self.finish_metrics(slot);
        if row.is_empty() {
            return row;
        }
        let end = &self
            .player()
            .or(slot)
            .unwrap()
            .inspection
            .as_ref()
            .unwrap()
            .panel
            .end;
        row.extend([f64::from(end.focused), f64::from(end.ring)]);
        for r in [end.rect, end.note_rect] {
            row.extend(r.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }));
        }
        row
    }
    pub fn finish_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let (Some(p), Some(draft)) = (self.player().or(slot), self.draft.as_ref()) else {
            return vec![];
        };
        let Some(info) = &p.inspection else {
            return vec![];
        };
        let scene = &p.scene;
        let cursor = scene.cursor.as_ref().unwrap();
        let Some(hit) = cursor.contact() else {
            return vec![];
        };
        let grid = scene.playback.grid();
        let stock = scene.playback.material();
        let panel = &info.panel;
        let light = &panel.lighting;
        let a = p.assembly.as_ref().unwrap();
        let mut row = vec![
            cursor.time(),
            p.transport.clock.target(),
            p.duration,
            f64::from(p.playing()),
            f64::from(cursor.paused()),
            f64::from(cursor.acknowledged()),
            cursor.index() as f64,
        ];
        row.extend(cursor.position());
        row.extend([f64::from(hit.collision), hit.fraction, hit.gap]);
        row.extend(grid.cells.map(|x| x as f64));
        row.extend(grid.pitch);
        row.extend(grid.origin_xy);
        row.extend([
            scene.playback.bottom(),
            scene.playback.max_initial_height(),
            stock.revision() as f64,
            stock.removed(),
            match a.quality {
                Quality::Standard => 0.,
                Quality::Detail => 1.,
                Quality::Finish => 2.,
            },
            p.readout.progress as f64,
            draft.project.revision as f64,
            (self.motion_edits + p.buttons.edits()) as f64,
            f64::from(draft.project.dirty),
            draft.calculation_version as f64,
            f64::from(info.state.tool),
            f64::from(info.state.paths),
            f64::from(p.legend.visible_planes()),
            f64::from(info.state.transparent),
            f64::from(!info.state.tool),
            scene.layer.material_id().unwrap() as f64,
            f64::from(light.grazing),
            f64::from(light.angle),
            f64::from(light.contrast),
            f64::from(panel.finish.focused),
            f64::from(panel.finish.ring),
            f64::from(a.last.focus == 2),
            f64::from(a.last.focus == 2 && a.last.ring),
        ]);
        row.extend(panel.scroll().map(f64::from));
        for rect in [
            panel.finish.rect,
            a.last.boxes[5],
            a.last.boxes[2],
            Some(a.message.rect),
        ] {
            row.extend(rect.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }));
        }
        row.extend(p.buttons.projection());
        let camera = scene.overlays.as_ref().unwrap().view.camera().unwrap();
        for point in [cursor.position(), [0.; 3]] {
            row.extend(camera.project(point));
        }
        row.extend(scene.layer.lighting().unwrap().map(f64::from));
        assert_eq!(row.len(), 78);
        row
    }
}
