//! Stock selection surface and handover to the host after Escape.
//! Only the existing size readout survives here. The full editor, result
//! renderer and the target for focus belong to the surrounding workspace.
use super::super::panel::Panel;
use super::{Cancel, Player, Probe};
use egui::{Key, Modifiers, Rect, Ui};
use oficina_parity::editor::{
    simulation_exit::{FocusRequest, Inspector, Restore, SavedView},
    stock_origin::Dismissal,
};

pub(super) struct Returned {
    action: Restore,
    panel: Panel,
    tablet: bool,
    edits: u32,
}

impl Returned {
    pub(super) fn dimensions(&mut self, ui: &Ui) {
        self.panel
            .dimensions(ui, ui.ctx().content_rect(), self.tablet);
    }
}

// In the portable tablet picker the size disclosure is at the end of
// document focus order. Tab leaves the controls. A reverse Tab can re-enter.
// No phantom button to represent browser chrome or a native window border.
pub(super) fn size_tab(ui: &Ui, outside: &mut bool, tablet: bool, panel: &mut Panel) {
    if !tablet {
        return;
    }
    let id = ui.make_persistent_id("touch-size");
    if *outside {
        if ui.input_mut(|i| i.consume_key(Modifiers::SHIFT, Key::Tab)) {
            ui.memory_mut(|m| m.move_focus(egui::FocusDirection::None));
            panel.restore_button_focus(ui);
            *outside = false;
        } else if ui.input(|i| i.pointer.any_pressed() || i.key_pressed(Key::Tab)) {
            *outside = false;
        }
    } else if panel.display().button_focus
        && ui.input_mut(|i| !i.modifiers.shift && i.consume_key(Modifiers::NONE, Key::Tab))
    {
        ui.memory_mut(|m| {
            // egui has computed Tab direction before this frame's widgets.
            // Consuming the key alone would refocus the first widget.
            m.move_focus(egui::FocusDirection::None);
            m.surrender_focus(id);
        });
        *outside = true;
    }
}

impl Probe {
    pub fn continuation_available(&self) -> bool {
        self.player().is_some_and(Player::can_resume)
    }

    pub fn returned(&self) -> bool {
        self.restored.is_some() || self.editor.is_some()
    }

    pub(super) fn escape(&mut self, ui: &Ui, slot: &mut Option<Player>) {
        let draft = self.draft.as_mut().unwrap();
        let command = draft.cancel_stock_picker(Cancel::Escape);
        assert_eq!(
            command,
            Some(Dismissal::FocusToggleThenRequestInspectorClose)
        );
        let player = draft.preview.take().unwrap();
        self.layer = None;
        self.hint = None;
        self.above.clear();
        self.over = None;
        self.tab_out = false;
        self.focus = true;
        // This fixed simulation has no pending operation, modal or library
        // editor. The host must supply its own real canLeave in those cases.
        let inspector = Inspector {
            visible: true,
            modal_open: false,
            pack_dialog_open: false,
            return_button_visible: !player.tablet,
        };
        if let Some(action) = SavedView::close_on_escape(&mut self.saved, inspector, false, || true)
        {
            self.toggle = None;
            self.mouse = None;
            self.focus = false;
            self.restored = Some(Returned {
                action,
                panel: player.panel,
                tablet: player.tablet,
                edits: player.buttons.edits() + self.motion_edits,
            });
        } else {
            *slot = Some(player);
        }
        ui.ctx().request_repaint();
    }

    fn surface_panel(&self) -> &Panel {
        if let Some(r) = &self.restored {
            &r.panel
        } else {
            &self.player().unwrap().panel
        }
    }

    pub fn surface_description(&self) -> &str {
        self.surface_panel().description()
    }

    /// Camera, draft, disclosure, focus, hint and either a return request
    /// or the current set of projected handles. A request is not DOM focus.
    pub fn surface_row(&self) -> Vec<f64> {
        let draft = self.draft.as_ref().unwrap();
        let (camera, edits) = if let Some(r) = &self.restored {
            (r.action.view.camera, r.edits)
        } else {
            let p = self.player().unwrap();
            (p.buttons.camera(), p.buttons.edits() + self.motion_edits)
        };
        let d = self.surface_panel().display();
        let mut out = camera.angles.to_vec();
        let v = camera.projection;
        out.extend([
            v.pan_x,
            v.pan_y,
            v.zoom,
            draft.project.revision as f64,
            edits as f64,
            f64::from(draft.project.dirty),
            draft.calculation_version as f64,
            f64::from(draft.picking),
            f64::from(draft.preview.is_some()),
            f64::from(self.saved.is_some()),
        ]);
        let rect = |r: Option<Rect>| {
            r.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            })
        };
        out.extend(rect(d.button));
        out.extend(rect(d.group));
        out.extend([
            d.expanded.map_or(-1., f64::from),
            f64::from(d.button_focus),
            f64::from(d.group_focus),
            f64::from(d.keyboard_ring),
        ]);
        if let Some(r) = &self.restored {
            out.extend([
                f64::from(r.action.view.limits),
                f64::from(r.action.paths),
                f64::from(r.action.simulation_paths),
                f64::from(r.action.focus == FocusRequest::OriginButton),
            ]);
        } else {
            let player = self.player().unwrap();
            out.extend(rect(self.mouse));
            out.extend([
                f64::from(player.buttons.view_focused()),
                f64::from(self.focus),
            ]);
            out.extend(player.view_focus()[..2].iter().copied());
            let c = player.scene.cursor.as_ref().unwrap();
            let material = player.scene.playback.material();
            out.extend([
                c.time(),
                material.revision() as f64,
                material.removed(),
                f64::from(c.paused()),
                f64::from(c.acknowledged()),
            ]);
            let layer = self.layer.as_ref().unwrap();
            for i in 0..18 {
                out.extend(rect(layer.targets.bounds(i)));
            }
        }
        out
    }
}
