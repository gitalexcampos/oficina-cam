//! Observe the live editor widgets after closing the simulation.
//! The comparison runner owns all reference values.
use super::{Player, Probe};
use egui::Rect;
use oficina_parity::cam::work_origin::resolve_origin;

impl Probe {
    pub fn editor_zero_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let (Some(editor), Some(draft)) = (&self.editor, &self.draft) else {
            return vec![];
        };
        let Some(frame) = editor.frame else {
            return vec![];
        };
        let Ok(origin) = resolve_origin(draft.size, &draft.parameters) else {
            return vec![];
        };
        let result = editor.preview.has_paths();
        let mut row = vec![
            f64::from(draft.picking),
            f64::from(result),
            f64::from(!draft.picking && result && editor.paths),
            f64::from(self.player().or(slot).is_some()),
            draft.project.revision as f64,
            (editor.buttons.edits() + self.motion_edits) as f64,
            f64::from(draft.project.dirty),
            draft.calculation_version as f64,
            draft.parameters.origin_point.unwrap(),
        ];
        row.extend(origin.position);
        row.extend(editor.buttons.projection());
        let [x, y, _] = editor.view.block.size;
        for point in [
            [0.; 3],
            [x, 0., 0.],
            [0., y, 0.],
            [x, y, 0.],
            [x / 2., y / 2., editor.view.block.bottom],
            origin.position,
        ] {
            row.extend(frame.project(point));
        }
        row.extend(
            [
                self.focus,
                self.body_focus,
                editor.paths,
                editor.legend.visible_planes(),
            ]
            .map(f64::from),
        );
        let mut observe = |rect: Option<Rect>| {
            row.extend(rect.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }))
        };
        let footer = self.hint.filter(|_| editor.tablet);
        for rect in [
            Some(editor.canvas),
            self.toggle,
            Some(editor.buttons.view_boxes()[1]),
            Some(editor.buttons.display_boxes()[0]),
            editor.legend_state.panel,
            footer.map(|h| h.panel),
            footer.and_then(|h| h.finish),
        ] {
            observe(rect);
        }
        for i in 0..18 {
            observe(editor.targets.as_ref().and_then(|t| t.bounds(i)));
        }
        assert_eq!(row.len(), 140);
        row
    }
}
