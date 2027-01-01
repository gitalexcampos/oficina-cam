//! Workspace publication on both sides of the simulation-owner transition.
use super::{Player, Probe};
use egui::{pos2, vec2, Rect};

impl Probe {
    pub fn exit_buffer(&self, model: bool) -> Vec<u8> {
        let preview = &self.editor.as_ref().expect("returned editor").preview;
        if model {
            preview.model().packed()
        } else {
            preview
                .paths()
                .map_or_else(Vec::new, |paths| paths.packed().to_vec())
        }
    }
    pub fn exit_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let active = self.player().or(slot);
        let Some(draft) = self.draft.as_ref() else {
            return vec![];
        };
        let (
            canvas,
            view,
            frame,
            buttons,
            legend,
            tip,
            limits,
            paths,
            simulation_paths,
            machine,
            focus_machine,
            timeline,
            pending,
        ) = if let Some(editor) = &self.editor {
            assert!(active.is_none());
            let Some(frame) = editor.frame else {
                return vec![];
            };
            (
                editor.canvas,
                editor.view,
                frame,
                &editor.buttons,
                editor.legend_state.panel,
                editor.last_tip,
                editor.legend.visible_planes(),
                editor.paths,
                false,
                editor.preview.model().machine_rows().is_some(),
                false,
                None,
                editor.waiting_for_ribbon,
            )
        } else {
            let Some(p) = active else { return vec![] };
            let Some(info) = &p.inspection else {
                return vec![];
            };
            let Some(panel) = self.panels else {
                return vec![];
            };
            let view = p.scene.overlays.as_ref().unwrap().view;
            let v = &p.values;
            if v.len() < 4 {
                return vec![];
            }
            let timeline = Rect::from_min_size(
                pos2(v[0] as f32, v[1] as f32),
                vec2(v[2] as f32, v[3] as f32),
            );
            // This fixture enters with general paths checked. The independent
            // checkbox on the open inspector controls simulation paths only.
            (
                panel.view,
                view,
                view.camera().unwrap(),
                &p.buttons,
                p.legend_state.panel,
                p.scene.cursor.as_ref().unwrap().position(),
                p.legend.visible_planes(),
                true,
                info.state.paths,
                info.drawn_machine,
                info.panel.focused == 5,
                Some(timeline),
                false,
            )
        };
        let visible = if active.is_some() {
            simulation_paths
        } else {
            paths
        };
        let mut row = [
            active.is_some(),
            active.is_some_and(Player::playing),
            self.layer.is_some(),
            self.saved.is_none(),
            machine,
        ]
        .map(f64::from)
        .to_vec();
        row.extend([
            draft.project.revision as f64,
            (buttons.edits() + self.motion_edits) as f64,
            f64::from(draft.project.dirty),
            draft.calculation_version as f64,
        ]);
        row.extend([paths, simulation_paths, limits, visible].map(f64::from));
        row.extend(buttons.projection());
        let [x, y, _] = view.block.size;
        for point in [
            [0.; 3],
            [x, 0., 0.],
            [0., y, 0.],
            [x, y, 0.],
            [x / 2., y / 2., view.block.bottom],
            tip,
        ] {
            row.extend(frame.project(point));
        }
        let [_, top, side, _] = buttons.view_boxes();
        for rect in [
            Some(canvas),
            self.close,
            Some(top),
            Some(side),
            Some(buttons.display_boxes()[0]),
            legend,
            timeline,
        ] {
            row.extend(rect.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }));
        }
        let focus = buttons.view_focus()[0];
        row.extend([focus == 3., focus == 2., focus_machine].map(f64::from));
        row.push(if pending {
            -1.
        } else {
            f64::from(self.body_focus)
        });
        assert_eq!(row.len(), 69);
        row
    }
}
