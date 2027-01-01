//! Simulation workspace. Keep drawer lifetime independent of the draft,
//! the preview and the camera. Screen measurements come from the live widgets.
use super::super::dock::Frame;
use super::{Player, Probe};
use egui::{pos2, vec2, Rect, Ui};
use oficina_parity::editor::tablet_dock::{Drawer, Request};

impl Probe {
    pub fn ui(&mut self, ui: &mut Ui, slot: &mut Option<Player>) {
        self.close = None;
        self.handle_command(ui, slot);
        if let Some(mut editor) = self.editor.take() {
            debug_assert!(slot.is_none() && self.player().is_none());
            editor.show(ui, self);
            if let Some(status) = &mut self.status {
                status.show(ui, &editor);
            }
            self.editor = Some(editor);
            return;
        }
        let active = self.player().or(slot.as_ref());
        // A partial classic capture includes just the right column. Give any
        // remaining horizontal room to the persistent project tree.
        if let Some(p) = active.filter(|p| {
            !p.tablet
                && p.inspection.is_some()
                && self.layer.is_none()
                && (self.panels.is_some()
                    || p.inspection
                        .as_ref()
                        .is_some_and(|i| i.initial_scroll.is_some())
                    || p.scene.cursor.as_ref().is_some_and(|c| c.paused()))
        }) {
            let area = self.work_area(ui, false);
            let [w, h] = p.scene.overlays.as_ref().unwrap().view.viewport;
            let tree_width = (area.width() - w as f32 - 360.).max(0.);
            let view = Rect::from_min_size(
                pos2(area.left() + tree_width, area.bottom() - h as f32),
                vec2(w as f32, h as f32),
            );
            let inspector =
                Rect::from_min_max(view.right_top() - vec2(0., 35.), area.right_bottom());
            let tree = (tree_width > 0.).then(|| {
                Rect::from_min_max(pos2(area.left(), inspector.top()), view.left_bottom())
            });
            self.panels = Some(Frame {
                view,
                inspector: Some(inspector),
                tree,
                tabs: Default::default(),
            });
            self.content(ui, slot);
            if let (Some(frame), Some(player)) = (tree, slot.as_mut()) {
                self.workspace(ui, frame, view, inspector, player);
            }
            self.exit_control(ui, slot);
            self.body_focus = ui.memory(|m| m.focused().is_none());
            return;
        }
        // This assembly exercise begins at the first whole-block stop.
        // Narrow overlays require a separate reference and hit-test ordering.
        let qualified = active.is_some_and(|p| {
            p.tablet
                && ui.ctx().content_rect().width() >= 600.
                && (self.panels.is_some()
                    || p.inspection
                        .as_ref()
                        .is_some_and(|i| i.initial_scroll.is_some())
                    || (p.scene.cursor.as_ref().is_some_and(|c| c.paused())
                        && p.assembly.as_ref().is_some_and(|a| a.region.is_none())))
        });
        let picking = self.layer.is_some();
        self.panels = qualified.then(|| Frame::layout(self.work_area(ui, true), self.drawer));
        let panels = self.panels;
        if let Some(frame) = panels {
            frame.begin(ui);
        }
        self.content(ui, slot);
        let Some(frame) = panels else {
            return;
        };
        if self.restored.is_some() || self.confirmed.is_some() {
            self.panels = None;
            return;
        }
        // Metadata for the same fixed assembly as the motion input.
        // Only the open project has a visible, interactive tree.
        self.tree.show(
            ui,
            frame.tree.unwrap_or(frame.view),
            frame.tree.is_some(),
            &oficina_ui::tablet_tree::Contents {
                project: "Projeto CAM",
                unit: "mm",
                configuration: "Configuração 1",
                offset: "G54",
                post: "Mach3",
                model: "Superfície de exemplo",
                operations: 0,
                draft: Some(("Paralelo 3D", "Rascunho · T2")),
                file_status:
                    "Projeto sem arquivo. Use Salvar projeto quando quiser guardar este trabalho.",
            },
        );
        let command = if picking != self.layer.is_some() {
            Some(if picking {
                Request::EndSelection
            } else {
                Request::BeginSelection
            })
        } else {
            frame.show(ui)
        };
        if let Some(command) = command {
            self.drawer = self.drawer.transition(command, true);
            ui.ctx().request_repaint();
        }
        self.exit_control(ui, slot);
        self.body_focus = ui.memory(|m| m.focused().is_none());
    }

    pub fn tree_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let mut row = self.dock_metrics(slot);
        if row.is_empty() {
            return row;
        }
        let (focus, ring) = self.tree.focus();
        row.extend(self.tree.disclosures().map(f64::from));
        row.push(focus.map_or(0., |section| (section as usize + 1) as f64));
        row.push(f64::from(ring));
        row.extend(self.tree.scroll().map(f64::from));
        for r in self.tree.bounds() {
            row.extend(r.map_or([-1.; 4], |rect| {
                [rect.left(), rect.top(), rect.width(), rect.height()].map(f64::from)
            }));
        }
        row
    }

    pub fn dock_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let Some(frame) = self.panels else {
            return vec![];
        };
        let Some(p) = self.player().or(slot) else {
            return vec![];
        };
        let Some(draft) = self.draft.as_ref() else {
            return vec![];
        };
        if p.values.len() < 44
            || self.toggle.is_none()
            || self.layer.is_some() != self.hint.is_some()
        {
            return vec![];
        }
        let mut row = vec![
            match self.drawer {
                Drawer::Folded => 0.,
                Drawer::Project => 1.,
                Drawer::Inspector => 2.,
            },
            f64::from(draft.picking),
            f64::from(self.focus),
            f64::from(p.values[36] == 4.),
            f64::from(self.body_focus),
        ];
        let scene = self.layer.as_ref();
        let canvas = scene.map_or(frame.view, |layer| layer.canvas);
        let bounds = |r: Option<Rect>| {
            r.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            })
        };
        for r in [
            Some(frame.view),
            Some(canvas),
            frame.tree,
            frame.inspector,
            frame.tabs.project,
            frame.tabs.restore,
            frame.tabs.collapse,
            frame.tabs.fold,
            self.toggle,
            self.hint.map(|h| h.panel),
            self.hint.and_then(|h| h.finish),
        ] {
            row.extend(bounds(r));
        }
        row.extend_from_slice(&p.values[..4]);
        for i in 0..18 {
            row.extend(bounds(scene.and_then(|layer| layer.targets.bounds(i))));
        }
        let cursor = p.scene.cursor.as_ref().unwrap();
        let stock = p.scene.playback.material();
        let hit = cursor.contact().expect("paused contact");
        row.extend(p.buttons.projection());
        let projection = p.scene.overlays.as_ref().unwrap().view.camera().unwrap();
        for point in [cursor.position(), [0.; 3]] {
            row.extend(
                scene.map_or_else(|| projection.project(point), |layer| layer.project(point)),
            );
        }
        row.extend([
            draft.project.revision as f64,
            (self.motion_edits + p.buttons.edits()) as f64,
            f64::from(draft.project.dirty),
            draft.calculation_version as f64,
            cursor.time(),
            stock.revision() as f64,
            stock.removed(),
            f64::from(cursor.paused()),
            f64::from(cursor.acknowledged()),
            cursor.index() as f64,
        ]);
        row.extend(cursor.position());
        row.extend([hit.fraction, hit.gap, f64::from(hit.collision)]);
        row
    }
}
