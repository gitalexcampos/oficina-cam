//! Independent readings of the no-result route, including disabled controls.
use super::{Player, Probe};
use egui::Rect;

impl Probe {
    pub fn editor_empty_labels(&self) -> String {
        let mut labels = [""; 5];
        labels[0] = &self.status.as_ref().unwrap().message;
        if self.empty_open() {
            let panel = &self.editor.as_ref().unwrap().empty.as_ref().unwrap().panel;
            labels[1] = panel.empty.state_text;
            labels[2] = &panel.finish.description;
            labels[3] = &panel.end.note;
            labels[4] = panel.empty.scope_text;
        }
        labels.join("\t")
    }

    pub fn editor_empty_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let (Some(editor), Some(cmd), Some(status)) = (&self.editor, &self.command, &self.status)
        else {
            return vec![];
        };
        let mut v = self.editor_zero_metrics(slot);
        if v.is_empty() {
            return v;
        }
        v.truncate(40);
        let open = self.empty_open();
        let panel = editor.empty.as_ref().filter(|_| open).map(|e| &e.panel);
        let bar = editor.empty.as_ref().and_then(|e| e.bar.as_ref());
        v.extend([
            f64::from(open),
            f64::from(self.saved.is_some()),
            self.saved.map_or(-1., |s| f64::from(s.limits)),
            f64::from(cmd.expanded),
            f64::from(cmd.focused == 1),
            f64::from(cmd.focused == 2),
            f64::from(cmd.focused == 1 && cmd.ring),
            f64::from(cmd.focused == 2 && cmd.ring),
            status.kind as f64,
            f64::from(bar.is_some()),
        ]);
        v.extend(self.saved.map_or([-1.; 6], |s| {
            let [yaw, pitch, roll] = s.camera.angles;
            let p = s.camera.projection;
            [yaw, pitch, roll, p.pan_x, p.pan_y, p.zoom]
        }));
        for rect in [
            Some(editor.canvas),
            self.toggle,
            self.panels.and_then(|p| p.inspector),
            panel.and_then(|p| p.boxes[0]),
            self.close,
            bar.map(|b| b.boxes[0]),
            bar.map(|b| b.play),
            bar.map(|b| b.boxes[3]),
            panel.and_then(|p| p.end.rect),
            bar.map(|b| b.boxes[7]),
            bar.map(|b| b.speed),
            cmd.trigger,
            cmd.button,
            status.area,
        ] {
            v.extend(rect.map_or([-1.; 4], |r: Rect| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }));
        }
        if let (Some(p), Some(b)) = (panel, bar) {
            let e = &p.empty;
            let c = b.controls;
            v.extend(
                [
                    c.play,
                    c.restart,
                    e.end_enabled,
                    c.progress,
                    c.speed,
                    e.view_enabled,
                    e.inspect_enabled,
                    e.quality_enabled,
                    e.material_enabled,
                    e.machine_enabled,
                    e.paths_enabled,
                    e.tool_enabled,
                    e.selected_enabled,
                ]
                .map(|enabled| f64::from(!enabled)),
            );
            v.extend(p.scroll().map(f64::from));
        } else {
            v.extend([-1.; 13]);
            v.extend([0.; 3]);
        }
        assert_eq!(v.len(), 128);
        v
    }
}
