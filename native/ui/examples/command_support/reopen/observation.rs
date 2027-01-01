//! Observations of the session and actual laid-out widgets in the same frame.
use super::Flow;
use egui::{pos2, vec2, Rect};
use oficina_ui::{
    localization::Language,
    project_reopen::{dialog::Display, Browse, Entry},
    tablet_tree::Contents,
};

#[derive(Default)]
pub(super) struct Sample {
    values: Vec<f64>,
    labels: String,
}

pub(super) fn labels(
    l: Language,
    data: &Contents<'_>,
    entry: Option<&Entry>,
    tree: &Browse,
    dialog: &Display,
    status: &str,
    count: &str,
    label: &str,
    total: &str,
) -> String {
    let visible = tree.frame.is_some();
    let entry = entry.filter(|_| tree.row.is_some());
    let show = dialog.panel.is_some();
    [
        status,
        if visible { data.project } else { "" },
        entry.map_or("", |e| e.detail.as_str()),
        entry.map_or("", |e| e.badge),
        entry.map_or("", |e| e.timing.as_str()),
        if tree.recalc.is_some() {
            l.text("Recalcular operações")
        } else {
            ""
        },
        if show {
            l.text("Percursos atualizados")
        } else {
            ""
        },
        if show { count } else { "" },
        if show { label } else { "" },
        if show { l.text("Fechar") } else { "" },
        total,
        if visible { data.file_status } else { "" },
    ]
    .join("\t")
}

impl Flow {
    pub fn metrics(&self) -> Vec<f64> {
        self.observation.values.clone()
    }
    pub fn labels(&self) -> String {
        self.observation.labels.clone()
    }

    pub(super) fn sample(
        &self,
        tree: &Browse,
        dialog: &Display,
        [x, y, w, h]: [f32; 4],
        labels: String,
    ) -> Sample {
        let doc = self.document.as_ref();
        let saved = doc.and_then(|d| d.face.saved_face().ok());
        let calculated = doc.and_then(|d| d.face.result());
        let revision = doc.map_or(0, |d| d.face.revision());
        let mut values = vec![
            revision as f64,
            f64::from(self.version),
            doc.map_or(0., |d| f64::from(d.session)),
            0., // fixed view, no camera edits in this flow
            f64::from(revision != 0),
            f64::from(doc.is_some() && calculated.is_none()),
            0.,
            1., // input file has no write handle; one active document
            f64::from(saved.is_some()),
            doc.map_or(0., |d| d.face.operation_id() as f64),
            saved.as_ref().map_or(0., |op| op.diameter),
            f64::from(doc.is_some_and(|d| d.face.selected())),
            f64::from(calculated.is_some()), // single flat path
            calculated.map_or(0., |r| r.estimate.points as f64),
            calculated.map_or(0., |r| r.estimate.passes as f64),
            f64::from(doc.is_some()),
            f64::from(self.tablet && tree.frame.is_some()),
            if dialog.focused {
                2.
            } else {
                f64::from(tree.focus)
            },
            f64::from(if dialog.focused {
                dialog.ring
            } else {
                tree.ring
            }),
            f64::from(dialog.panel.is_some()),
            f64::from(tree.reachable),
        ];
        values.extend(tree.scroll.map(f64::from));
        let canvas = Rect::from_min_size(pos2(x, y), vec2(w, h));
        for rect in [
            tree.project_tab,
            tree.opener,
            tree.frame,
            tree.clip,
            tree.model,
            tree.row,
            tree.recalc,
            dialog.panel,
            dialog.close_button,
            Some(canvas),
            tree.footer,
            dialog.progress,
        ] {
            values.extend(rect.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }));
        }
        Sample { values, labels }
    }
}
