//! Physical panels of an open simulation workspace. The logical panel
//! remains open when the tree replaces the inspector or both are folded.
use egui::{Color32, Rect, Ui};
use oficina_parity::editor::tablet_dock::{Drawer, Request};
use oficina_ui::tablet_dock::{self, Action, PanelRects};

#[derive(Clone, Copy)]
pub(super) struct Frame {
    pub view: Rect,
    pub tree: Option<Rect>,
    pub inspector: Option<Rect>,
    pub tabs: PanelRects,
}

impl Frame {
    pub fn layout(area: Rect, drawer: Drawer) -> Self {
        let columns = drawer.columns(area.width().round() as u32, area.height().round() as u32);
        let mut view = area;
        view.min.x += columns.viewport[0] as f32;
        view.max.x = area.left() + columns.viewport[1] as f32;
        let tree = (columns.tree > 0.).then(|| {
            let mut r = area;
            r.max.x = r.left() + columns.tree as f32;
            r
        });
        let inspector = (columns.inspector > 0.).then(|| {
            let mut r = area;
            r.min.x = r.right() - columns.inspector as f32;
            r
        });
        let tabs = tablet_dock::rects(view, tree, inspector);
        Self {
            view,
            tree,
            inspector,
            tabs,
        }
    }

    pub fn edges(self) -> impl Iterator<Item = Rect> {
        [self.tabs.project, self.tabs.restore].into_iter().flatten()
    }

    pub fn begin(self, ui: &Ui) {
        if let Some(tree) = self.tree {
            ui.painter()
                .rect_filled(tree, 0., Color32::from_rgb(48, 54, 64));
            let mut header = tree;
            header.max.y = header.top() + 44.;
            ui.painter()
                .rect_filled(header, 0., Color32::from_rgb(39, 51, 65));
        }
    }

    pub fn show(self, ui: &mut Ui) -> Option<Request> {
        const TREE: &str = "Projeto";
        const EDIT: &str = "Simulação de usinagem";
        tablet_dock::panel_titles(ui, self.tree, self.inspector, TREE, EDIT);
        let action = tablet_dock::show(ui, self.tabs, TREE, EDIT, "Recolher painel")?;
        Some(match action {
            Action::Project => Request::ShowProject,
            Action::Restore => Request::RestoreInspector,
            Action::Collapse => Request::FoldProject,
            Action::Fold => Request::FoldInspector,
        })
    }
}
