//! XYZ editor session without a running simulation or a stored operation.
//! app.js:2566–2574, 2604, tablet.js:139–142. Keep the draft and the
//! calculated display separate. Only a valid choice invalidates the paths.
use super::{host_trig, returned::Editor, Cancel, Probe};
use egui::{Key, Rect, Response, Ui};
use oficina_parity::cam::work_origin::Plane;
use oficina_ui::stock_picker::hint::confirmation;

impl Editor {
    pub(super) fn zero_confirmation(&self, ui: &Ui, host: &Probe, outer: Rect) {
        let draft = host.draft.as_ref().expect("XYZ draft");
        if !draft.picking {
            if let Some(message) = &host.confirmed {
                let label = message
                    .origin
                    .as_ref()
                    .map_or("confira o painel", |o| o.z_label);
                let point = draft.parameters.origin_point.unwrap() as u8;
                let text = self.language.origin_confirmation(point, label);
                confirmation(ui, outer, &text);
            }
        }
    }

    pub(super) fn origin_action(
        &mut self,
        ui: &mut Ui,
        host: &mut Probe,
        button: Response,
        chosen: Option<(Plane, u8)>,
        suppressed: bool,
    ) {
        let draft = host.draft.as_mut().expect("XYZ draft");
        if !draft.picking {
            if suppressed || !button.clicked() {
                return;
            }
            let mut camera = self.buttons.camera();
            if !draft.open_editor_picker(&mut camera, 0., host_trig, self.features) {
                return;
            }
            self.buttons.set_camera(camera);
            host.confirmed = None;
        } else {
            let footer = host
                .hint
                .expect("origin hint")
                .show_localized(ui, self.language);
            let escape = ui.input(|i| i.key_pressed(Key::Escape));
            let cancel = if escape {
                Some(Cancel::Escape)
            } else if suppressed {
                return;
            } else if footer {
                Some(Cancel::TabletFooter)
            } else if button.clicked() {
                Some(Cancel::Toggle)
            } else {
                None
            };
            if let Some(source) = cancel {
                // Escape has no inspector left to close on this route.
                draft
                    .cancel_stock_picker(source)
                    .expect("open origin picker");
                if source == Cancel::TabletFooter {
                    button.surrender_focus();
                } else {
                    button.request_focus();
                }
            } else if let Some((plane, point)) = chosen {
                // Isolated draft, no project I/O or background recalculation.
                let Ok(confirmed) = draft.choose(point, plane, false, false) else {
                    return;
                };
                self.preview.invalidate_paths();
                // The previous result, including the motion source, is retired.
                // The empty inspector only keeps display settings and the last note.
                if let Some(source) = self.reopen.take() {
                    self.empty = Some(super::empty::Empty::new(
                        source.invalidate(self.unit, self.language),
                        plane == Plane::Top,
                    ));
                }
                host.confirmed = Some(confirmed);
                button.request_focus();
            } else {
                return;
            }
        }
        self.contacts = Default::default();
        self.waiting_for_ribbon = false;
        ui.ctx().request_repaint();
    }
}
