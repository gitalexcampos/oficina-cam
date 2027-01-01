//! Observe the legend without driving the editor or changing its focus.
use super::{Player, Probe};

impl Probe {
    pub fn editor_legend_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let (Some(editor), Some(command)) = (&self.editor, &self.command) else {
            return vec![];
        };
        let mut row = self.editor_zero_metrics(slot);
        if row.is_empty() {
            return row;
        }
        row.truncate(40); // shared owner, project, camera, projection and toggles
        let legend = &editor.legend_state;
        for rect in [
            Some(editor.canvas),
            self.toggle,
            legend.panel,
            legend.trigger,
            legend.paths_checkbox,
            legend.paths_label,
            legend.checkbox,
            legend.label,
        ]
        .into_iter()
        .chain(legend.rows)
        {
            row.extend(rect.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }));
        }
        row.push(f64::from(legend.expanded));
        row.push(legend.aria_expanded.map_or(-1., f64::from));
        row.extend(
            [
                legend.trigger_focused,
                legend.paths_focused,
                legend.focused,
                editor.buttons.view_focused(),
                legend.paths_ring,
                legend.ring,
                legend.trigger_ring,
                command.focused == 1,
            ]
            .map(f64::from),
        );
        assert_eq!(row.len(), 98);
        row
    }
}
