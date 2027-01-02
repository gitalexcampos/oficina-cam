//! Tablet operation shortcuts reference visible source commands; hidden pins
//! retain their position when the workbench changes.
use crate::localization::Language;
use egui::{vec2, Area, Button, Frame, Key, Modifiers, Order, Rect, Response, Sense, Ui, UiKind};
use oficina_parity::editor::layout::{move_tablet_shortcut, tablet_shortcut_ids};

type Command = (&'static str, &'static str, bool);

#[derive(Clone, Copy)]
struct Drag(&'static str);

struct Change {
    id: &'static str,
    pin: bool,
    before: Option<&'static str>,
}

pub(super) struct Shortcuts {
    ids: Vec<&'static str>,
    editing: bool,
    frame: Option<Rect>,
    focus: Option<&'static str>,
    pub(super) controls: Vec<(&'static str, Rect)>,
}

impl Default for Shortcuts {
    fn default() -> Self {
        Self {
            ids: tablet_shortcut_ids(None, &["contours2d", "parallel"]),
            editing: false,
            frame: None,
            focus: None,
            controls: vec![],
        }
    }
}

impl Shortcuts {
    pub(super) fn ids(&self) -> &[&'static str] {
        &self.ids
    }

    pub(super) fn pin(&mut self, id: &'static str, pin: bool, before: Option<&'static str>) {
        self.ids = move_tablet_shortcut(&self.ids, id, pin, before);
    }

    pub(super) fn open(&self) -> bool {
        self.editing
    }

    pub(super) fn close(&mut self) {
        self.editing = false;
        self.frame = None;
        self.focus = None;
    }

    pub(super) fn show(
        &mut self,
        ui: &mut Ui,
        lang: Language,
        commands: &[Command],
    ) -> Option<&'static str> {
        self.controls.clear();
        let mut activate = None;
        let mut change = None;
        let selected: Vec<_> = self
            .ids
            .iter()
            .filter_map(|id| commands.iter().find(|c| &c.0 == id).copied())
            .collect();
        for &(id, label, enabled) in &selected {
            let button = Button::new(lang.text(label))
                .min_size(vec2(44., 44.))
                .sense(if self.editing {
                    Sense::click_and_drag()
                } else {
                    Sense::click()
                });
            let quick = ui.add_enabled(enabled || self.editing, button);
            let target = match id {
                "face" => "quick-face",
                "zContour" | "zlevel" => "quick-z",
                _ => id,
            };
            self.controls.push((target, quick.interact_rect));
            if self.editing {
                self.interact(&quick, id, true, &mut change);
            } else if quick.clicked() && enabled {
                activate = Some(id);
            }
        }
        let title = lang.text("Editar atalhos de operações");
        let pencil = ui
            .add(Button::selectable(self.editing, lang.text("Atalhos")).min_size(vec2(44., 44.)))
            .on_hover_text(title);
        self.controls.push(("shortcuts", pencil.interact_rect));
        if !ui.is_enabled() || (self.editing && pencil.clicked()) {
            self.close();
            return activate;
        }
        if pencil.clicked() {
            self.editing = true;
        }
        if !self.editing {
            return activate;
        }
        let ctx = ui.ctx();
        let dismiss = ctx.input(|i| {
            !i.focused
                || self.frame.is_some_and(|r| {
                    i.pointer.any_pressed()
                        && i.pointer
                            .interact_pos()
                            .is_some_and(|pos| !r.contains(pos) && !ui.min_rect().contains(pos))
                })
        });
        if dismiss || ctx.input_mut(|i| i.consume_key(Modifiers::NONE, Key::Escape)) {
            self.close();
            if !dismiss {
                pencil.request_focus();
            }
            return None;
        }
        let available: Vec<_> = commands
            .iter()
            .copied()
            .filter(|c| !self.ids.contains(&c.0))
            .collect();
        let screen = ctx.content_rect().shrink(4.);
        let area = Area::new(pencil.id.with("tablet-shortcuts"))
            .order(Order::Foreground)
            .kind(UiKind::Popup)
            .accessible_name(title)
            .fixed_pos(pencil.rect.left_bottom())
            .constrain_to(screen)
            .default_width(368.)
            .fade_in(false)
            .show(ctx, |ui| {
                Frame::popup(ui.style())
                    .show(ui, |ui| {
                        ui.set_max_width((screen.width() - 20.).clamp(44., 348.));
                        let done = ui
                            .horizontal_wrapped(|ui| {
                                ui.strong(title);
                                ui.add(Button::new(lang.text("Concluir")).min_size(vec2(44., 44.)))
                            })
                            .inner;
                        self.controls.push(("done-pins", done.interact_rect));
                        if self.frame.is_none() {
                            done.request_focus();
                        }
                        ui.label(lang.text("Arraste pelo ícone ou toque para mover."));
                        egui::ScrollArea::vertical()
                            .max_height((screen.height() - 140.).max(44.))
                            .show(ui, |ui| {
                                self.group(ui, lang, true, &selected, &mut change);
                                self.group(ui, lang, false, &available, &mut change);
                            });
                        done.clicked()
                    })
                    .inner
            });
        self.frame = Some(area.response.rect);
        if area.inner {
            self.close();
            pencil.request_focus();
        } else if let Some(change) = change.filter(|v| commands.iter().any(|c| c.0 == v.id)) {
            self.ids = move_tablet_shortcut(&self.ids, change.id, change.pin, change.before);
            self.focus = Some(change.id);
            ctx.request_repaint();
        }
        None
    }

    fn group(
        &mut self,
        ui: &mut Ui,
        lang: Language,
        pinned: bool,
        commands: &[Command],
        change: &mut Option<Change>,
    ) {
        let group = ui.vertical(|ui| {
            ui.take_available_width();
            ui.strong(lang.text(if pinned { "Atalhos" } else { "Operações" }));
            if pinned && commands.is_empty() {
                ui.label(lang.text("Arraste para cá"));
            }
            ui.horizontal_wrapped(|ui| {
                for &(id, label, _) in commands {
                    let (sign, action) = if pinned {
                        ("−", "Remover dos atalhos")
                    } else {
                        ("+", "Adicionar aos atalhos")
                    };
                    let name = lang.text(label);
                    let button = Button::new(format!("{sign} {name}"))
                        .min_size(vec2(44., 44.))
                        .sense(Sense::click_and_drag());
                    let tile = ui
                        .push_id(id, |ui| ui.add(button))
                        .inner
                        .on_hover_text(format!("{} · {name}", lang.text(action)));
                    let target = match id {
                        "face" => {
                            if pinned {
                                "unpin-face"
                            } else {
                                "pin-face"
                            }
                        }
                        "zContour" | "zlevel" => {
                            if pinned {
                                "unpin-z"
                            } else {
                                "pin-z"
                            }
                        }
                        _ => id,
                    };
                    self.controls.push((target, tile.interact_rect));
                    if self.focus == Some(id) {
                        tile.request_focus();
                        tile.scroll_to_me(None);
                        self.focus = None;
                    }
                    self.interact(&tile, id, pinned, change);
                }
            });
        });
        if let Some(drag) = group.response.dnd_release_payload::<Drag>() {
            *change = Some(Change {
                id: drag.0,
                pin: pinned,
                before: None,
            });
        }
    }

    fn interact(
        &self,
        button: &Response,
        id: &'static str,
        pinned: bool,
        change: &mut Option<Change>,
    ) {
        button.dnd_set_drag_payload(Drag(id));
        if let Some(drag) = button.dnd_release_payload::<Drag>() {
            *change = Some(Change {
                id: drag.0,
                pin: pinned,
                before: Some(id),
            });
        } else if button.clicked() {
            *change = Some(Change {
                id,
                pin: !pinned,
                before: None,
            });
        }
    }
}
