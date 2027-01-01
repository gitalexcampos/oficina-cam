//! No-result inspector for the isolated XYZ draft. Never builds a stock or
//! installs a player. The view is saved independently from calculation state.
use super::{returned::Editor, Probe};
use egui::{Key, Rect, Ui};
use oficina_parity::editor::{
    simulation_exit::{Inspector as Gate, SavedView},
    tablet_dock::Drawer,
};
use oficina_ui::{
    simulation_inspector::{close_button, EmptyPreferences, Inspector},
    timeline::EmptyTimelineResponse,
};

pub(super) struct Empty {
    pub panel: Inspector,
    pub(super) prefs: EmptyPreferences,
    pub bar: Option<EmptyTimelineResponse>,
    pub refused: bool,
    pub top: bool,
}

impl Empty {
    pub fn new((panel, prefs): (Inspector, EmptyPreferences), top: bool) -> Self {
        Self {
            panel,
            prefs,
            bar: None,
            refused: false,
            top,
        }
    }
}

impl Probe {
    pub(super) fn empty_open(&self) -> bool {
        self.editor.as_ref().is_some_and(|e| e.empty_open(self))
    }

    pub(super) fn open_empty(&mut self) -> bool {
        let Some(editor) = self.editor.as_mut() else {
            return false;
        };
        let Some(empty) = editor.empty.as_mut() else {
            return false;
        };
        if editor.preview.has_paths() || editor.reopen.is_some() {
            return false;
        }
        self.saved = Some(SavedView {
            camera: editor.buttons.camera(),
            limits: editor.legend.visible_planes(),
        });
        self.draft.as_mut().unwrap().picking = false;
        self.drawer = Drawer::Inspector;
        empty.prefs.visibility.paths = false;
        empty.refused = true;
        true
    }
}

impl Editor {
    pub(super) fn empty_open(&self, host: &Probe) -> bool {
        self.empty.is_some() && host.saved.is_some()
    }

    // Paint the scrollable background before the workspace title and fold
    // control. Keep the floating timeline above the scene's zero notice.
    pub(super) fn empty_inspector(&mut self, ui: &mut Ui, host: &mut Probe) {
        let empty = self.empty.as_mut().unwrap();
        let side = host.panels.and_then(|p| p.inspector);
        let panel = &mut empty.panel;
        let prefs = &mut empty.prefs;
        let previous = (prefs.visibility.paths, prefs.visibility.tool, prefs.quality);
        panel.unit = self.unit;
        panel.show_empty(
            ui,
            side,
            prefs,
            self.contacts.browser.as_deref().unwrap_or_default(),
        );
        let changed = (prefs.visibility.paths, prefs.visibility.tool, prefs.quality) != previous;
        let changes = u32::from(changed) + panel.light_inputs + panel.material_inputs;
        for _ in 0..changes {
            host.draft.as_mut().unwrap().project.mark();
        }
    }

    pub(super) fn show_empty(&mut self, ui: &mut Ui, host: &mut Probe, outer: Rect) -> Rect {
        let empty = self.empty.as_mut().unwrap();
        let side = host.panels.and_then(|p| p.inspector);
        let close = side.is_some_and(|r| {
            let x = close_button(ui, r, self.tablet, self.language);
            host.close = Some(x.rect);
            x.clicked()
        });
        let bar = self
            .timeline
            .show_empty(ui, outer, self.tablet, self.language);
        let bounds = bar.boxes[0];
        let speed = empty
            .bar
            .as_ref()
            .is_some_and(|last| last.multiplier != bar.multiplier);
        if speed {
            host.draft.as_mut().unwrap().project.mark();
        }
        empty.bar = Some(bar);
        // Dropdowns receive Escape first, as does the stock picker.
        if !host.draft.as_ref().unwrap().picking
            && (close || host.command_close || ui.input(|i| i.key_pressed(Key::Escape)))
        {
            let gate = Gate {
                visible: true,
                modal_open: false,
                pack_dialog_open: false,
                return_button_visible: !self.tablet,
            };
            if let Some(action) = SavedView::close_on_escape(&mut host.saved, gate, false, || true)
            {
                self.buttons.set_camera(action.view.camera);
                self.legend.set_visible_planes(action.view.limits);
                self.paths = action.paths;
                empty.prefs.visibility.paths = action.simulation_paths;
                empty.bar = None;
                empty.panel.reset_scroll();
                host.panels = None;
                host.drawer = Drawer::Folded;
                host.command_return = !self.tablet;
                ui.memory_mut(|m| {
                    if let Some(id) = m.focused() {
                        m.surrender_focus(id);
                    }
                });
                ui.ctx().request_repaint();
            }
        }
        bounds
    }
}
