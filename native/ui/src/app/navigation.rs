//! F3 · src/ui/workspace.js:240–263, tablet.js and tablet-shortcuts.js.
//! Row edits stay on the row. Its context menu sends only the existing
//! recalculate command and must recheck its availability on every frame.
// The shortcut editor of the former bench stays covered by its test.
#[allow(dead_code)]
mod shortcuts;
#[cfg(all(test, not(target_arch = "wasm32")))]
mod tests;
mod workbench;

use crate::localization::Language;
use egui::{
    vec2, Area, Button, Context, EventFilter, FocusDirection, Frame, Id, Key, Modifiers, Order,
    PointerButton, Pos2, Rect, Response, Ui, UiKind,
};
use oficina_parity::editor::{
    layout::{tablet_layout, Preference},
    tablet_dock::{Drawer, Request},
};

struct ContextMenu {
    id: u64,
    anchor: Id,
    screen: Rect,
    pos: Pos2,
    available: bool,
    seen: bool,
    frame: Option<Rect>,
    command: Option<Rect>,
}

pub struct Navigation {
    menu: Option<ContextMenu>,
    shortcuts: shortcuts::Shortcuts,
    workbench: workbench::Switcher,
    layout_controls: Vec<(&'static str, Rect)>,
    controls: Vec<(&'static str, Rect)>,
    pub drawer: Drawer,
    pub preference: Preference,
}

impl Default for Navigation {
    fn default() -> Self {
        Self {
            menu: None,
            shortcuts: Default::default(),
            workbench: Default::default(),
            layout_controls: vec![],
            controls: vec![],
            drawer: Drawer::Folded,
            preference: Preference::Auto,
        }
    }
}

impl Navigation {
    /// An opened example has its own coordinate system. Keep device
    /// preferences but never a selection or an anchor from the last project.
    pub fn reset_project(&mut self) {
        self.menu = None;
        self.workbench = Default::default();
        self.shortcuts.close();
    }

    #[cfg_attr(not(test), allow(dead_code))]
    pub fn modes(&mut self, ui: &mut Ui, lang: Language, locked: bool) -> bool {
        self.workbench.show(ui, lang, locked, None)
    }

    pub fn classic_modes(&mut self, ui: &mut Ui, lang: Language, locked: bool, rect: Rect) -> bool {
        self.workbench.show(ui, lang, locked, Some(rect))
    }

    pub fn xyz(&self) -> bool {
        self.workbench.xyz()
    }

    /// Pinned operations, kept while the layout changes.
    pub fn pins(&self) -> &[&'static str] {
        self.shortcuts.ids()
    }

    pub fn pin(&mut self, id: &'static str, pin: bool, before: Option<&'static str>) {
        self.shortcuts.pin(id, pin, before);
    }

    /// The selector of the tablet bar: same states, its own closed drawing.
    pub fn tablet_modes(&mut self, ui: &mut Ui, lang: Language, locked: bool, rect: Rect) -> bool {
        self.workbench.touch = true;
        let xyz = self.workbench.show(ui, lang, locked, Some(rect));
        self.workbench.touch = false;
        xyz
    }

    /// Hit regions from widgets rendered in this pass, never fixed probe positions.
    pub fn command_rects(&self) -> Vec<(&'static str, Rect)> {
        self.controls.clone()
    }

    pub fn tablet(&self, ctx: &Context, coarse: bool) -> bool {
        let screen = ctx.content_rect();
        tablet_layout(
            coarse,
            screen.width() as u32,
            screen.height() as u32,
            self.preference,
        )
        .active
    }

    pub fn panel(&mut self, request: Request, inspector: bool) {
        self.drawer = self.drawer.transition(request, inspector);
        self.menu = None;
        self.shortcuts.close();
        self.workbench.close();
    }

    pub fn settings(&mut self, ui: &mut Ui, language: impl Into<Language>) {
        use Preference::{Auto, Classic, Tablet};
        let lang = language.into();
        let label = |mode| {
            lang.text(match mode {
                Auto => "Automático",
                Classic => "Modo clássico",
                Tablet => "Modo tablet",
            })
        };
        let previous = self.preference;
        let title = ui.label(lang.text("Modo de interface"));
        let combo = egui::ComboBox::from_id_salt("layout-preference")
            .selected_text(label(previous))
            .show_ui(ui, |ui| {
                for (mode, id) in [
                    (Auto, "layout-auto"),
                    (Classic, "layout-classic"),
                    (Tablet, "layout-tablet"),
                ] {
                    let choice = ui.selectable_value(&mut self.preference, mode, label(mode));
                    self.layout_controls.push((id, choice.interact_rect));
                }
            });
        self.layout_controls
            .push(("layout", combo.response.labelled_by(title.id).interact_rect));
        if previous != self.preference {
            self.menu = None;
            self.shortcuts.close();
            self.workbench.close();
            ui.ctx().request_repaint();
        }
    }

    /// Supply only visible commands, in ribbon order. Pinned entries delegate to
    /// the same handler as the ribbon, including its current enabled state.
    #[cfg_attr(not(test), allow(dead_code))]
    pub fn shortcuts(
        &mut self,
        ui: &mut Ui,
        language: impl Into<Language>,
        commands: &[(&'static str, &'static str, bool)],
    ) -> Option<&'static str> {
        if !self.workbench.xyz() {
            self.shortcuts.close();
            return None;
        }
        self.shortcuts.show(ui, language.into(), commands)
    }

    pub fn open(&self) -> bool {
        self.menu.is_some() || self.workbench.open() || self.shortcuts.open()
    }

    pub fn menu_rect(&self) -> Option<Rect> {
        self.menu.as_ref()?.command
    }

    /// Register every visible operation in the current pass. The enabled state
    /// is supplied by the controller even during non-modal recalculation.
    pub fn row(&mut self, row: &Response, id: u64, can_recalculate: bool, more_clicked: bool) {
        let ctx = &row.ctx;
        if let Some(menu) = self
            .menu
            .as_mut()
            .filter(|m| m.id == id && m.anchor == row.id)
        {
            menu.seen = true;
            menu.available = can_recalculate;
        }
        let keyboard = row.has_focus()
            && !ctx.text_edit_focused()
            && ctx.input_mut(|i| {
                i.consume_key(Modifiers::SHIFT, Key::F10)
                    || i.consume_key(Modifiers::NONE, Key::Menu)
            });
        // Disabled buttons do not receive egui's click. Keep their context
        // visible during a run, without making the edit action interactive.
        let secondary = row.secondary_clicked()
            || (!row.enabled()
                && row.contains_pointer()
                && ctx.input(|i| i.pointer.button_clicked(PointerButton::Secondary)));
        if keyboard || more_clicked || secondary {
            self.workbench.close();
            self.shortcuts.close();
            let pos = if secondary {
                ctx.pointer_interact_pos().unwrap_or(row.rect.left_bottom())
            } else {
                row.rect.left_bottom()
            };
            self.menu = Some(ContextMenu {
                id,
                anchor: row.id,
                screen: ctx.content_rect(),
                pos,
                available: can_recalculate,
                seen: true,
                frame: None,
                command: None,
            });
            ctx.request_repaint();
        }
    }

    /// Call after drawing the tree. Losing the row or changing the layout
    /// invalidates a pending menu, even if a later project reuses its ID.
    pub fn show(&mut self, ctx: &Context, language: impl Into<Language>) -> Option<u64> {
        if self.workbench.controls.is_empty() {
            self.workbench.close();
        }
        if self.shortcuts.controls.is_empty() {
            self.shortcuts.close();
        }
        self.controls.clear();
        self.controls.append(&mut self.layout_controls);
        self.controls.append(&mut self.workbench.controls);
        self.controls.append(&mut self.shortcuts.controls);
        self.controls.retain(|(_, r)| r.is_positive());
        let mut menu = self.menu.take()?;
        let outside = ctx.input(|i| {
            !i.focused
                || i.key_pressed(Key::Tab)
                || i.events
                    .iter()
                    .any(|e| matches!(e, egui::Event::MouseWheel { .. }))
                || menu.frame.is_some_and(|r| {
                    i.pointer.any_pressed()
                        && i.pointer.interact_pos().is_some_and(|p| !r.contains(p))
                })
        });
        if !menu.seen || menu.screen != ctx.content_rect() || outside {
            return None;
        }
        if ctx.input_mut(|i| i.consume_key(Modifiers::NONE, Key::Escape)) {
            ctx.memory_mut(|m| m.request_focus(menu.anchor));
            return None;
        }
        menu.seen = false;
        let lang = language.into();
        let area = Area::new(menu.anchor.with(("tree-context-menu", menu.id)))
            .order(Order::Foreground)
            .kind(UiKind::Menu)
            .accessible_name(lang.text("Ações da operação"))
            .fixed_pos(menu.pos)
            .constrain_to(menu.screen.shrink(4.))
            .default_size(vec2(232., 60.))
            .fade_in(false)
            .show(ctx, |ui| {
                Frame::menu(ui.style())
                    .show(ui, |ui| {
                        let button = Button::new(lang.text("Atualizar percurso"))
                            .min_size(vec2(180., 44.))
                            .wrap();
                        ui.add_enabled(menu.available, button)
                    })
                    .inner
            });
        menu.frame = Some(area.response.rect);
        menu.command = Some(area.inner.rect);
        // The operation popup has a single command. All four navigation keys
        // select that command, or stay on the menu when the command is blocked.
        let moved = ctx.input_mut(|i| {
            [Key::ArrowUp, Key::ArrowDown, Key::Home, Key::End]
                .into_iter()
                .any(|key| i.consume_key(Modifiers::NONE, key))
        });
        let target = if menu.available {
            area.inner.id
        } else {
            area.response.id
        };
        ctx.memory_mut(|m| {
            if moved {
                m.move_focus(FocusDirection::None);
            }
            if !m.has_focus(target) {
                m.request_focus(target);
            }
            m.set_focus_lock_filter(
                target,
                EventFilter {
                    vertical_arrows: true,
                    escape: true,
                    ..Default::default()
                },
            );
        });
        if menu.available && area.inner.clicked() {
            ctx.memory_mut(|m| m.request_focus(menu.anchor));
            return Some(menu.id);
        }
        self.menu = Some(menu);
        None
    }
}
