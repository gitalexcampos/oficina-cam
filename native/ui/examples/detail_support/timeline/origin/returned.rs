//! Release simulation-only resources on close, retaining the same editor result.
//! This host is scoped to the fixed, calculated XYZ assembly in the live probe.
use super::super::{
    camera::Buttons,
    dock::Frame as Panels,
    panel::{mouse_hint, Panel},
    touch::Contacts,
};
use super::{host_trig, Player, Probe};
use egui::{vec2, Rect, Ui};
use oficina_parity::{
    editor::{
        detail_readout::display_unit::DisplayUnit,
        simulation_exit::{Inspector, SavedView},
        tablet_dock::{Drawer, Request},
        touch_navigation::Input,
    },
    render::guides::{Frame, Rotation},
};
use oficina_ui::{
    legend::{Display, Legend},
    localization::Language,
    render::{annotations::Labels, detail::DetailView, editor_preview::EditorPreview},
    simulation_inspector::close_button,
    tablet_dock::{self, Action},
    tablet_tree::Contents,
};

pub(super) struct Editor {
    pub preview: EditorPreview,
    pub view: DetailView,
    pub frame: Option<Frame>,
    pub canvas: Rect,
    tree_width: f32,
    header_height: f32,
    pub buttons: Buttons,
    pub paths: bool,
    pub legend: Legend,
    pub legend_state: Display,
    pub tablet: bool,
    pub last_tip: [f64; 3],
    pub waiting_for_ribbon: bool,
    pub(super) panel: Panel,
    pub(super) empty: Option<super::empty::Empty>,
    pub(super) reopen: Option<super::super::reopen::Reopen>,
    pub(super) timeline: oficina_ui::timeline::Timeline,
    pub(super) contacts: Contacts,
    pub(super) features: Option<[usize; 3]>,
    pub(super) targets: Option<oficina_ui::stock_picker::Targets>,
    planes: [f64; 3],
    pub(super) unit: DisplayUnit,
    pub(super) language: Language,
}
impl Probe {
    pub(crate) fn editor_contacts(&mut self, events: Vec<Input>) {
        if let Some(editor) = &mut self.editor {
            editor.contacts.browser = Some(events);
        }
    }

    /// Consume Escape only after menus, timeline and the origin picker.
    pub(super) fn exit_control(&mut self, ui: &mut Ui, slot: &mut Option<Player>) {
        let Some(p) = slot.as_ref() else { return };
        let Some(info) = p.inspection.as_ref() else {
            return;
        };
        if self.layer.is_some()
            || info.model.is_none()
            || self.saved.is_none()
            || self.draft.is_none()
        {
            return;
        }
        let Some(layout) = self.panels else { return };
        let pressed = layout.inspector.is_some_and(|r| {
            let close = close_button(ui, r, p.tablet, info.panel.lighting.language);
            self.close = Some(close.rect);
            close.clicked()
        });
        let escape = ui.input(|i| {
            i.events.iter().any(|e| {
                matches!(
                    e,
                    egui::Event::Key {
                        key: egui::Key::Escape,
                        pressed: true,
                        ..
                    }
                )
            })
        });
        if !pressed && !escape && !self.command_close {
            return;
        }
        // As in the existing picker exercise, this known draft has no blocking
        // operation, modal or pack dialog. No other project is admitted here.
        let gate = Inspector {
            visible: true,
            modal_open: false,
            pack_dialog_open: false,
            return_button_visible: !p.tablet,
        };
        let Some(action) = SavedView::close_on_escape(&mut self.saved, gate, false, || true) else {
            return;
        };
        let mut player = slot.take().unwrap();
        let mut info = player.inspection.take().unwrap();
        let reopen = if self.command.is_some() {
            super::super::reopen::Reopen::take(&mut player, &mut info)
        } else {
            None
        };
        self.command_return = self.command.is_some() && !player.tablet;
        let mut view = player.scene.overlays.take().unwrap().view;
        view.machine_bounds = None;
        view.holder_extent = 0.;
        player.buttons.set_camera(action.view.camera);
        player.legend.set_visible_planes(action.view.limits);
        // The draft, its revision and geometry stay in this host. Ownership
        // of just the two editor buffers moves out of the retiring session.
        self.editor = Some(Editor {
            preview: EditorPreview::new(info.model.take().unwrap(), info.paths),
            view,
            frame: None,
            canvas: Rect::NOTHING,
            tablet: player.tablet,
            tree_width: layout.tree.map_or(0., |r| r.width()),
            header_height: layout.view.top() - self.work_area(ui, player.tablet).top(),
            buttons: player.buttons,
            panel: player.panel,
            reopen,
            empty: None,
            timeline: player.timeline,
            contacts: Contacts::default(),
            features: info.editor_features,
            targets: None,
            planes: player.mounting[12..15].try_into().unwrap(),
            last_tip: player.scene.cursor.as_ref().unwrap().position(),
            unit: info.panel.unit,
            language: info.panel.lighting.language,
            paths: action.paths,
            legend: player.legend,
            legend_state: Default::default(),
            // The classic return target is outside this workspace crop.
            waiting_for_ribbon: !player.tablet && self.command.is_none(),
        });
        self.drawer = Drawer::Folded;
        self.panels = None;
        self.toggle = None;
        self.close = None;
        self.focus = false;
        self.mouse = None;
        ui.memory_mut(|m| {
            if let Some(id) = m.focused() {
                m.surrender_focus(id);
            }
        });
        ui.ctx().request_repaint();
    }
}

impl Editor {
    fn columns(&mut self, ui: &mut Ui, host: &mut Probe) -> (Rect, Option<Panels>) {
        let area = host.work_area(ui, self.tablet);
        let l = self.language;
        let inspector_open = self.empty_open(host);
        if !self.tablet {
            let mut rect = area;
            rect.min += vec2(self.tree_width, self.header_height);
            let side = inspector_open.then(|| {
                rect.max.x -= 360.;
                Rect::from_min_max(egui::pos2(rect.right(), rect.top() - 35.), area.max)
            });
            if let Some(side) = side {
                host.panels = Some(Panels {
                    view: rect,
                    tree: None,
                    inspector: Some(side),
                    tabs: Default::default(),
                });
                self.empty_inspector(ui, host);
            }
            if self.tree_width > 0. {
                let tree = Rect::from_min_max(area.min, rect.left_bottom());
                if let Some(unit) = host.project_column(ui, tree, rect, side, self.unit, l) {
                    self.unit = unit;
                    host.draft.as_mut().unwrap().project.mark();
                    ui.ctx().request_repaint();
                }
            }
            return (rect, None);
        }
        let mut frame = Panels::layout(area, host.drawer);
        if inspector_open {
            host.panels = Some(frame);
            self.empty_inspector(ui, host);
        } else {
            frame.tabs.restore = None;
        }
        frame.begin(ui);
        let tool = format!("{} · T2", l.text("Rascunho"));
        host.tree.show(
            ui,
            frame.tree.unwrap_or(frame.view),
            frame.tree.is_some(),
            &Contents {
                project: l.text("Projeto CAM"),
                unit: self.unit.suffix(),
                configuration: l.text("Configuração 1"),
                offset: "G54",
                post: "Mach3",
                model: l.text("Superfície de exemplo"),
                operations: 0,
                draft: Some((l.text("Paralelo 3D"), &tool)),
                file_status: l.text(
                    "Projeto sem arquivo. Use Salvar projeto quando quiser guardar este trabalho.",
                ),
            },
        );
        (frame.view, Some(frame))
    }

    // The wgpu preview covers the entire canvas, including the two vertical
    // drawer tabs. Register them once, above the preview, before scene input.
    fn tablet_controls(&self, ui: &mut Ui, host: &mut Probe, frame: Panels) {
        if self.empty_open(host) {
            if let Some(request) = frame.show(ui) {
                host.drawer = host.drawer.transition(request, true);
                ui.ctx().request_repaint();
            }
            return;
        }
        tablet_dock::panel_titles(ui, frame.tree, None, "Projeto", "");
        let event = tablet_dock::show(ui, frame.tabs, "Projeto", "", "Recolher painel");
        let command = match event {
            Some(Action::Project) => Some(Request::ShowProject),
            Some(Action::Collapse) => Some(Request::FoldProject),
            _ => None,
        };
        if let Some(request) = command {
            host.drawer = host.drawer.transition(request, false);
            ui.ctx().request_repaint();
        }
    }

    pub(super) fn show(&mut self, ui: &mut Ui, host: &mut Probe) {
        let (outer, tablet_frame) = self.columns(ui, host);
        let mut edges: Vec<Rect> = tablet_frame.into_iter().flat_map(Panels::edges).collect();
        let picking = host.draft.as_ref().unwrap().picking;
        let mut rect = outer;
        if picking && self.tablet {
            rect.max.y -= 84.;
        }
        self.canvas = rect;
        let camera = self.buttons.camera();
        let [yaw, pitch, roll] = camera.angles;
        self.view.rotation = Rotation::from_angles(yaw, pitch, roll, host_trig);
        self.view.pan = [camera.projection.pan_x, camera.projection.pan_y];
        self.view.zoom = camera.projection.zoom;
        self.view.viewport = [rect.width(), rect.height()].map(f64::from);
        let visible = (self.legend.visible_planes(), self.paths);
        self.draw_editor(ui, host.draft.as_ref().unwrap());
        if let Some(frame) = tablet_frame {
            self.tablet_controls(ui, host, frame);
        }
        self.panel.set_unit(self.unit);
        self.panel.dimensions(ui, outer, self.tablet);
        // The tablet disclosure remains actionable over a G54 notification.
        if self.tablet {
            self.zero_confirmation(ui, host, outer);
        }
        let empty = self.empty_open(host);
        self.legend_state = if empty {
            self.legend.show(ui, outer, self.tablet)
        } else {
            self.legend.show_editor_picking(
                ui,
                outer,
                self.tablet,
                &mut self.paths,
                self.language,
                picking,
            )
        };
        if !self.tablet {
            self.zero_confirmation(ui, host, outer);
        }
        edges.extend(self.legend_state.trigger);
        let hint = if empty && self.tablet {
            None
        } else {
            mouse_hint(ui, outer, self.tablet)
        };
        let bar_index = empty.then(|| {
            let index = edges.len();
            edges.push(self.timeline.empty_rect(outer, self.tablet, self.language));
            index
        });
        edges.extend(
            self.panel
                .occluders(self.legend_state.panel, hint)
                .into_iter()
                .flatten(),
        );
        let canvas = Buttons::canvas(ui, rect);
        // The browser keeps focus on the view after Escape. Leave the key
        // event available to the origin picker and the command menu.
        if canvas.has_focus() {
            ui.memory_mut(|m| {
                m.set_focus_lock_filter(
                    canvas.id,
                    egui::EventFilter {
                        escape: true,
                        ..Default::default()
                    },
                )
            });
        }
        let button = self.features.is_some().then(|| {
            oficina_ui::stock_picker::scene::toggle_localized(
                ui,
                outer,
                self.tablet,
                picking,
                self.language,
            )
        });
        host.toggle = button.as_ref().map(|r| r.rect);
        host.focus = button.as_ref().is_some_and(|r| r.has_focus());
        let preset = self.buttons.presets(ui, outer, self.tablet);
        host.hint =
            picking.then(|| oficina_ui::stock_picker::hint::Hint::layout(outer, self.tablet));
        if let Some(panel) = host.hint.filter(|_| self.tablet) {
            edges.push(panel.panel);
        }
        let hits = self
            .targets
            .as_ref()
            .map(|t| t.show_buttons_localized(ui, outer, &edges, self.language))
            .unwrap_or_default();
        let selected = self
            .buttons
            .picker_cube(ui, outer, self.tablet, self.view.rotation, &edges);
        // On a portrait tablet the floating controls cover the cube and
        // Home. Paint them last, retaining the actual post-drag bounds.
        if let Some(index) = bar_index {
            edges[index] = self.show_empty(ui, host, outer);
        }
        let handle = |p| {
            self.targets
                .as_ref()
                .is_some_and(|t| t.hit(p, outer, &edges, hits.focus).is_some())
        };
        let before = self.buttons.motion_edits;
        let (changed, suppressed) = self.buttons.apply_input(
            ui,
            &canvas,
            rect,
            preset,
            selected,
            &mut self.contacts,
            if picking { -10. } else { 0. },
            picking.then_some(&handle as &dyn Fn(egui::Pos2) -> bool),
            |point| {
                host.toggle.is_some_and(|r| r.contains(point))
                    || edges.iter().any(|r| r.contains(point))
            },
        );
        let moved = self.buttons.motion_edits - before;
        host.motion_edits += moved + u32::from(selected.is_some());
        let actions = moved
            + u32::from(preset.is_some() || selected.is_some())
            + u32::from(visible != (self.legend.visible_planes(), self.paths));
        if actions > 0 {
            self.waiting_for_ribbon = false;
            for _ in 0..actions {
                host.draft.as_mut().unwrap().project.mark();
            }
        }
        if actions > 0 || changed {
            ui.ctx().request_repaint();
        }
        if let Some(button) = button {
            self.origin_action(ui, host, button, hits.chosen, suppressed);
        }
        host.body_focus = ui.memory(|m| m.focused().is_none());
    }

    fn draw_editor(&mut self, ui: &Ui, draft: &super::Draft) {
        use oficina_parity::{
            cam::work_origin::{resolve_origin, Plane},
            editor::stock_origin::editor_planes,
        };
        use oficina_ui::stock_picker::Targets;
        let origin = resolve_origin(draft.size, &draft.parameters)
            .expect("valid XYZ assembly")
            .position;
        let block = self.view.block;
        let planes = editor_planes([block.top, block.bottom, self.planes[2]], origin[2]);
        let words = ["Superior", "Inferior", "Segurança"].map(|name| self.language.text(name));
        let captions: [String; 3] = std::array::from_fn(|i| {
            format!(
                "{} · G54 Z{}",
                words[i],
                self.unit.length(planes[i] - origin[2], 3)
            )
        });
        let labels = Labels {
            heights: captions.each_ref().map(String::as_str),
            origin: self.language.text("G54 · ZERO"),
        };
        let selected = match draft.parameters.origin_z {
            Some("stock-top") => Some(Plane::Top),
            Some("stock-bottom") => Some(Plane::Bottom),
            _ => None,
        }
        .zip(draft.parameters.origin_point.map(|p| p as u8));
        self.targets = None;
        let painter = ui.ctx().layer_painter(egui::LayerId::background());
        self.frame = Some(
            self.preview
                .paint(
                    &painter,
                    self.canvas,
                    &self.view,
                    planes,
                    origin,
                    labels,
                    draft.picking,
                    self.legend.visible_planes(),
                    self.paths,
                    |frame| {
                        if draft.picking {
                            let targets =
                                Targets::project(&block, frame, None, self.canvas, selected);
                            targets.paint_canvas(ui);
                            self.targets = Some(targets);
                        }
                    },
                )
                .expect("supported XYZ editor"),
        );
    }
}
