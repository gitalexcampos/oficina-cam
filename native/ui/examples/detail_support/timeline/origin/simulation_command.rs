//! Route the actual simulation command above the editor and inspector.
//! This opt-in exercise adds only the supported command to the workspace.
use super::{Player, Probe};
use egui::{Rect, Ui};
use oficina_parity::editor::{simulation_exit::SavedView, tablet_dock::Drawer};

impl Probe {
    pub fn enable_simulation_command(&mut self) {
        self.command = Some(Default::default());
    }

    pub(super) fn work_area(&self, ui: &Ui, tablet: bool) -> Rect {
        let mut area = ui.ctx().content_rect();
        if self.command.is_some() {
            area.min.y += if tablet { 56. } else { 82. };
        }
        if self.status.is_some() {
            area.max.y -= if tablet { 30. } else { 29. };
        }
        area
    }

    pub(super) fn handle_command(&mut self, ui: &mut Ui, slot: &mut Option<Player>) {
        self.command_close = false;
        if self.command.is_none() {
            return;
        }
        let active = self.player().or(slot.as_ref());
        let profile = if let Some(editor) = &self.editor {
            Some((editor.tablet, editor.language))
        } else {
            active.and_then(|p| {
                p.inspection
                    .as_ref()
                    .map(|i| (p.tablet, i.panel.lighting.language))
            })
        };
        let Some((tablet, language)) = profile else {
            return;
        };
        let opened = active.is_some() || self.empty_open();
        let clicked = self.command.as_mut().unwrap().show(
            ui,
            tablet,
            language,
            std::mem::take(&mut self.command_return),
            opened,
        );
        if !clicked {
            return;
        }
        if opened {
            if tablet && self.drawer != Drawer::Inspector {
                self.drawer = Drawer::Inspector;
            } else {
                self.command_close = true;
            }
        } else if self.open_empty() {
            // A cleared draft keeps the inspector open, with no transport.
            self.reopen_error = None;
        } else if let Err(error) = self.reopen_editor(ui, slot) {
            // Other unsupported inputs must never take the empty-draft branch.
            self.reopen_error = Some(error);
        }
        ui.ctx().request_repaint();
    }

    fn reopen_editor(&mut self, ui: &Ui, slot: &mut Option<Player>) -> Result<(), String> {
        let editor = self.editor.as_mut().ok_or("missing editor")?;
        let source = editor.reopen.as_ref().ok_or("no eligible XYZ result")?;
        let saved = SavedView {
            camera: editor.buttons.camera(),
            limits: editor.legend.visible_planes(),
        };
        let prepared = source.prepare(ui.ctx(), &mut editor.buttons, editor.preview.has_paths())?;
        let editor = self.editor.take().unwrap();
        let (model, paths) = editor.preview.into_parts();
        let mut player = prepared.into_player(
            ui.ctx(),
            (model, paths.expect("validated result")),
            (editor.panel, editor.legend, editor.buttons),
            editor.unit,
            editor.language,
        );
        // Keep the user's playback rate and the timeline position. The fresh
        // transport supplies the new time, without inheriting contact state.
        player.timeline = editor.timeline;
        self.saved = Some(saved);
        self.drawer = Drawer::Inspector;
        self.reopen_error = None;
        self.confirmed = None;
        self.draft.as_mut().unwrap().picking = false;
        self.hint = None;
        self.toggle = None;
        self.focus = false;
        *slot = Some(player);
        Ok(())
    }
}
