//! The close and reopen exercises sample the same live controls. Here the
//! ribbon and the new cursor are included, and there is no focus sentinel.
use super::{Player, Probe};
use egui::Rect;

impl Probe {
    pub fn reopen_buffer(&self, slot: Option<&Player>, model: bool) -> Vec<u8> {
        if self.editor.is_some() {
            return self.exit_buffer(model);
        }
        let info = self.player().or(slot).unwrap().inspection.as_ref().unwrap();
        if model {
            info.model.as_ref().unwrap().packed()
        } else {
            info.paths.packed().to_vec()
        }
    }

    pub fn reopen_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let Some(cmd) = &self.command else {
            return vec![];
        };
        assert!(self.reopen_error.is_none(), "{:?}", self.reopen_error);
        let base = self.exit_metrics(slot);
        if base.is_empty() {
            return vec![];
        }
        let active = self.player().or(slot);
        let mut values = Vec::with_capacity(85);
        values.extend_from_slice(&base[..4]);
        values.extend_from_slice(&base[5..12]);
        values.extend_from_slice(&base[13..34]); // camera and five stable stock points
        values.extend_from_slice(&base[37..45]); // viewport and close
        values.extend_from_slice(&base[49..65]); // side, cube, legend and timeline
        for rect in [cmd.trigger, cmd.button] {
            values.extend(rect.map_or([-1.; 4], |r: Rect| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }));
        }
        values.extend(
            [
                cmd.expanded,
                cmd.focused == 1,
                cmd.focused == 2,
                self.body_focus,
                active.is_some_and(|p| p.values.get(36) == Some(&4.)),
                base[65] == 1.,
                cmd.ring,
            ]
            .map(f64::from),
        );
        if let Some(p) = active {
            let cursor = p.scene.cursor.as_ref().unwrap();
            let material = p.scene.playback.material();
            let hit = cursor.contact();
            values.extend([cursor.time(), p.duration, cursor.index() as f64]);
            values.extend(cursor.position());
            values.extend([
                material.revision() as f64,
                material.removed(),
                f64::from(cursor.paused()),
                f64::from(cursor.acknowledged()),
                f64::from(hit.is_some()),
                hit.map_or(-1., |h| h.fraction),
                hit.map_or(-1., |h| h.gap),
            ]);
            values.push(f64::from(p.inspection.as_ref().unwrap().panel.scroll()[0]));
        } else {
            values.extend([-1.; 13]);
            values.push(0.);
        }
        if let Some(p) = active {
            let a = p.assembly.as_ref().unwrap();
            let panel = &p.inspection.as_ref().unwrap().panel;
            let warning = a.message.rect;
            values.extend([warning.left(), warning.top(), warning.width()].map(f64::from));
            for r in [panel.machine.rects[0], a.last.boxes[2], a.last.boxes[5]] {
                let r = r.unwrap();
                values.extend([r.left(), r.top(), r.width(), r.height()].map(f64::from));
            }
            values.push(f64::from(p.transport.speed));
        } else {
            values.extend([-1.; 16]);
        }
        assert_eq!(values.len(), 101);
        values
    }
}
