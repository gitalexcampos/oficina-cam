//! Isolated component probe on the first whole-stock shank stop. The draft
//! holds the original Player while picking. No copied stock or second clock.
//! The clip only qualifies the origin layer; there is no NC or file action.
mod classic;
mod dock;
mod editor_observation;
mod editor_origin;
mod empty;
mod empty_metrics;
mod exit_metrics;
mod finish;
mod inspector;
mod legend_metrics;
mod machine;
mod reopen_metrics;
mod returned;
mod simulation_command;
mod status;
mod surface;
mod view;
mod workspace;
use super::{super::host_trig, Player};
use egui::{vec2, Pos2, Rect, Ui};
use oficina_parity::editor::simulation_exit::SavedView;
use oficina_parity::editor::touch_navigation::Target;
use oficina_parity::{
    cam::work_origin::{resolve_origin, Parameters},
    editor::{
        draft::ProjectChanges,
        stock_origin::{Cancel, Confirmation, DraftOrigin, StockContext},
    },
};
use oficina_ui::stock_picker::{
    hint::Hint,
    scene::{toggle, StockScene},
};

type Draft = DraftOrigin<'static, (), Player>;

#[derive(Default)]
pub struct Probe {
    drawer: oficina_parity::editor::tablet_dock::Drawer,
    panels: Option<super::dock::Frame>,
    body_focus: bool,
    tree: oficina_ui::tablet_tree::Tree,
    draft: Option<Draft>,
    saved: Option<SavedView>,
    restored: Option<surface::Returned>,
    editor: Option<returned::Editor>,
    command: Option<oficina_ui::simulation_command::Command>,
    command_close: bool,
    command_return: bool,
    reopen_error: Option<String>,
    status: Option<status::Status>,
    close: Option<Rect>,
    motion_edits: u32,
    mouse: Option<Rect>,
    tab_out: bool,
    pub layer: Option<StockScene>,
    pub confirmed: Option<Confirmation>,
    pub toggle: Option<Rect>,
    pub hint: Option<Hint>,
    pub focus: bool,
    pub over: Option<usize>,
    pub above: Vec<Rect>,
}

fn fixture(size: [f64; 3]) -> Draft {
    Draft {
        size,
        parameters: Parameters {
            origin_ref: Some("stock"),
            origin_point: Some(0.),
            origin_z: Some("model-top"),
            origin_axis: Some("x+"),
            origin_x: Some(0.),
            origin_y: Some(0.),
            origin_z_value: Some(0.),
            margin_x: Some(0.),
            margin_y: Some(0.),
            top: Some(0.),
            bottom_margin: Some(0.),
            ..Parameters::default()
        },
        preview: None,
        geometry: None,
        project: ProjectChanges {
            revision: 4,
            dirty: true,
        },
        calculation_version: 7,
        picking: false,
    }
}

fn prepare(ui: &Ui, draft: &Draft, outer: Rect) -> StockScene {
    let p = draft.preview.as_ref().unwrap();
    let zero = resolve_origin(draft.size, &draft.parameters).unwrap();
    // model-top is not stock-top, even with a zero top margin.
    StockScene::prepare(
        ui,
        &p.renderer,
        p.scene.overlays.as_ref().unwrap().view,
        &p.scene.playback,
        outer,
        p.tablet,
        zero.position,
        None,
        p.mounting[12..15].try_into().unwrap(),
    )
    .unwrap()
}

impl Probe {
    pub fn touch_rotating(&self) -> bool {
        self.editor.as_ref().is_some_and(|e| e.contacts.rotating)
            || self.player().is_some_and(|p| p.contacts.rotating)
    }

    /// Observe the actual player before the first transfer to the picker.
    pub fn paused_navigation(&self, p: &Player) -> Vec<f64> {
        assert!(self.layer.is_none() && self.player().is_none());
        let draft = self.draft.as_ref().unwrap();
        let cursor = p.scene.cursor.as_ref().unwrap();
        let camera = p.scene.overlays.as_ref().unwrap().view.camera().unwrap();
        let stock = p.scene.playback.material();
        let mut row = p.buttons.projection().to_vec();
        row.extend([
            draft.project.revision as f64,
            p.buttons.motion_edits as f64,
            f64::from(draft.project.dirty),
            draft.calculation_version as f64,
            f64::from(p.buttons.view_focused()),
            f64::from(p.contacts.rotating),
            cursor.time(),
            stock.revision() as f64,
            stock.removed(),
            f64::from(cursor.paused()),
            f64::from(cursor.acknowledged()),
            cursor.index() as f64,
        ]);
        row.extend(cursor.position());
        row.extend(camera.project(cursor.position()));
        row.extend(camera.project([0.; 3]));
        let hit = cursor.contact().expect("first shank stop");
        row.extend([
            hit.fraction,
            hit.gap,
            f64::from(hit.collision),
            f64::from(p.can_resume()),
        ]);
        row
    }

    /// Projection and draft telemetry only. No fixture truth is read from the comparison.
    pub fn view_row(&self, slot: Option<&Player>) -> Vec<f64> {
        let Some(p) = self.player().or(slot) else {
            return Vec::new();
        };
        let Some(draft) = &self.draft else {
            return Vec::new();
        };
        let mut row = p.camera()[..22].to_vec();
        row.extend(p.view_focus());
        row.extend([
            draft.project.revision as f64,
            draft.calculation_version as f64,
            f64::from(self.focus),
            f64::from(draft.picking),
        ]);
        if let Some(layer) = &self.layer {
            for i in 0..18 {
                row.extend(layer.targets.bounds(i).map_or([-1.; 4], |r| {
                    [r.left(), r.top(), r.width(), r.height()].map(f64::from)
                }));
            }
        }
        row
    }

    /// The picker always uses the actual player's controls and publication.
    pub fn timeline_row(&self) -> Vec<f64> {
        let Some(p) = self.player() else {
            return Vec::new();
        };
        let m = p.live_metrics();
        if m.len() != 102 {
            return Vec::new();
        }
        let panel = p.panel();
        let mut row = m[..42].to_vec();
        row.extend_from_slice(&m[45..55]);
        row.extend_from_slice(&m[86..90]);
        row.extend_from_slice(&m[96..98]);
        row.extend_from_slice(&panel[14..16]);
        let draft = self.draft.as_ref().unwrap();
        row.extend([
            draft.project.revision as f64,
            draft.calculation_version as f64,
            f64::from(draft.picking),
        ]);
        row
    }

    pub fn cube_row(&self, slot: Option<&Player>) -> Vec<f64> {
        let Some(p) = self.player().or(slot) else {
            return Vec::new();
        };
        let mut row = p.cube()[..10].to_vec();
        row.extend(p.buttons.projection());
        if let Some(draft) = self.draft.as_ref() {
            row.extend([
                draft.project.revision as f64,
                p.buttons.edits() as f64,
                draft.calculation_version as f64,
                f64::from(draft.picking),
                f64::from(self.focus),
            ]);
        }
        row
    }

    pub fn player(&self) -> Option<&Player> {
        self.draft.as_ref()?.preview.as_ref()
    }

    pub fn player_mut(&mut self) -> Option<&mut Player> {
        self.draft.as_mut()?.preview.as_mut()
    }

    /// Playback and the still-open stock picker must describe a single publication.
    pub fn resume_row(&self) -> Vec<f64> {
        let Some(p) = self.player() else {
            return Vec::new();
        };
        let draft = self.draft.as_ref().unwrap();
        let mut row = p.playback_metrics();
        let boxes = p.play_boxes();
        row.extend_from_slice(&boxes[..4]);
        row.extend_from_slice(&boxes[8..13]);
        row.extend_from_slice(&p.camera()[16..22]);
        row.extend([
            draft.project.revision as f64,
            draft.calculation_version as f64,
            f64::from(draft.picking),
            f64::from(p.scene.cursor.as_ref().unwrap().acknowledged()),
        ]);
        row
    }

    fn content(&mut self, ui: &mut Ui, slot: &mut Option<Player>) {
        if let Some(restored) = self.restored.as_mut() {
            restored.dimensions(ui);
            return;
        }
        if self.confirmed.is_some() {
            return;
        }
        if self.layer.is_none() {
            let player = slot.as_mut().expect("original simulation");
            self.saved.get_or_insert_with(|| SavedView {
                camera: player.buttons.camera(),
                limits: player.legend.visible_planes(),
            });
            let before = player.buttons.edits();
            let panel_inputs = player.inspection.as_ref().map_or(0, |p| p.edits);
            let finish = player.inspection.as_ref().map_or(0, |p| p.finish_edits);
            let moved = player.buttons.motion_edits;
            player.ui_with_origin(ui, true, self.panels);
            // The exercise has a single fixed XYZ block, no region editor.
            let pick = player.can_pick_origin()
                || (self.command.is_some()
                    && player
                        .inspection
                        .as_ref()
                        .is_some_and(|i| i.initial_scroll.is_some())
                    && !player.playing());
            if !pick && (self.draft.is_none() || player.inspection.is_none()) {
                self.toggle = None;
                return;
            }
            let view = player.scene.overlays.as_ref().unwrap().view;
            let size = view.block.size;
            let draft = self.draft.get_or_insert_with(|| fixture(size));
            self.motion_edits += player.buttons.motion_edits - moved
                + (player.inspection.as_ref().map_or(0, |p| p.finish_edits) - finish);
            let changes = player.inspection.as_ref().map_or(0, |p| p.edits) - panel_inputs;
            for _ in
                before..player.buttons.edits() + (player.buttons.motion_edits - moved) + changes
            {
                draft.project.mark();
            }
            if !pick || view.region != [0., size[0], 0., size[1]] {
                self.toggle = None;
                return;
            }
            let [w, h] = view.viewport;
            let rect = self.panels.map_or_else(
                || Rect::from_min_size(Pos2::ZERO, vec2(w as f32, h as f32)),
                |frame| frame.view,
            );
            let button = toggle(ui, rect, player.tablet, false);
            self.toggle = Some(button.rect);
            self.focus = button.has_focus();
            if !button.clicked() {
                return;
            }
            let mut camera = player.buttons.camera();
            draft.preview = slot.take();
            let access = StockContext {
                rotary: false,
                xyz_workbench: true,
                button_disabled: false,
                simulation_active: true,
                panel_open: true,
            };
            assert!(
                draft.open_stock_picker(access, &mut camera, 0., host_trig, |player| {
                    player
                        .transport
                        .clock
                        .pause(player.scene.cursor.as_ref().unwrap());
                })
            );
            let p = draft.preview.as_mut().unwrap();
            if camera != p.buttons.camera() {
                p.buttons.set_camera(camera);
                p.buttons
                    .reframe(ui, &mut p.scene, &p.renderer, &p.mounting);
            }
            let outer = if p.tablet {
                ui.ctx().content_rect()
            } else {
                rect
            };
            self.above = vec![p.timeline.panel_rect(outer, p.tablet, &p.readout)];
            self.layer = Some(prepare(ui, draft, outer));
            ui.ctx().request_repaint();
            return;
        }

        let draft = self.draft.as_mut().unwrap();
        let player = draft.preview.as_mut().unwrap();
        let outer = if player.tablet {
            self.panels
                .map_or_else(|| ui.ctx().content_rect(), |frame| frame.view)
        } else {
            self.layer.as_ref().unwrap().canvas
        };
        let previous = self.layer.as_ref().unwrap().canvas;
        let resize = previous.min != outer.min
            || previous.width() != outer.width()
            || (player.tablet && previous.height() != outer.height() - 84.);
        let changed = player.present(ui.ctx());
        // Reuse the inspector with the live state when restored during a pick.
        let replaced = self.panels.is_some_and(|frame| frame.inspector.is_some())
            && player.viewport(ui, self.panels).is_none();
        if resize || changed || replaced {
            self.layer = Some(prepare(ui, draft, outer));
        }
        let player = draft.preview.as_mut().unwrap();
        let layer = self.layer.as_ref().unwrap();
        layer.paint(ui);
        surface::size_tab(ui, &mut self.tab_out, player.tablet, &mut player.panel);
        let canvas = super::Buttons::canvas(ui, layer.canvas);
        player.panel.dimensions(ui, outer, player.tablet);
        self.mouse = super::panel::mouse_hint(ui, outer, player.tablet);
        player.scene.paint_contact(ui.painter(), layer.canvas);
        let button = toggle(ui, outer, player.tablet, true);
        self.toggle = Some(button.rect);
        self.focus = button.has_focus();
        let action = player.buttons.presets(ui, outer, player.tablet);
        let hint = Hint::layout(outer, player.tablet);
        self.hint = Some(hint);
        if !player.tablet {
            hint.show(ui);
        }
        // The footer covers only a strip of Home and the lower faces. The
        // classic non-interactive hint does not obscure pointer targets.
        self.above[0] = player
            .timeline
            .panel_rect(outer, player.tablet, &player.readout);
        self.above.truncate(1);
        if let Some(frame) = self.panels {
            self.above.extend(frame.edges());
        }
        if player.tablet {
            self.above.push(hint.panel);
        }
        self.above.extend(
            player
                .panel
                .occluders(None, self.mouse)
                .into_iter()
                .flatten(),
        );
        let hits = layer.targets.show_buttons(ui, outer, &self.above);
        let rotation = player.scene.overlays.as_ref().unwrap().view.rotation;
        let selected = player
            .buttons
            .picker_cube(ui, outer, player.tablet, rotation, &self.above);
        self.over = hits.hovered;
        let mut touch_camera = player.buttons.camera();
        let change = player.contacts.update(
            ui,
            layer.canvas,
            &mut touch_camera,
            player.buttons.view_focused(),
            -10.,
            |pos| {
                if layer
                    .targets
                    .hit(pos, outer, &self.above, hits.focus)
                    .is_some()
                {
                    Target::Handle
                } else if !layer.canvas.contains(pos)
                    || self.above.iter().any(|r| r.contains(pos))
                    || button.rect.contains(pos)
                    || player.buttons.covers(pos)
                {
                    Target::Covered
                } else {
                    Target::Scene
                }
            },
        );
        if change.focus {
            canvas.request_focus();
        }
        player.buttons.set_camera(touch_camera);
        let covered = |pos| {
            button.rect.contains(pos)
                || self.above.iter().any(|r| r.contains(pos))
                || layer
                    .targets
                    .hit(pos, outer, &self.above, hits.focus)
                    .is_some()
        };
        let (navigated, edits) = player
            .buttons
            .navigate(ui, &canvas, layer.canvas, true, covered);
        let navigated = navigated || change.edits > 0;
        let edits = edits + change.edits;
        self.motion_edits += edits;
        for _ in 0..edits {
            draft.project.mark();
        }
        if player.show_timeline(ui, outer, player.tablet.then_some(hint.panel)) {
            draft.project.mark();
        }
        let footer = player.tablet && hint.show(ui);
        // Speed owns Escape while its menu is open. Check the remaining key
        // events only after the timeline had the chance to consume that key.
        if ui.input(|i| {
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
        }) {
            button.request_focus();
            self.escape(ui, slot);
            return;
        }
        if !change.suppress && (button.clicked() || footer) {
            let source = if footer {
                Cancel::TabletFooter
            } else {
                Cancel::Toggle
            };
            assert!(draft.cancel_stock_picker(source).is_some());
            if footer {
                button.surrender_focus();
            }
            self.hint = None;
            *slot = draft.preview.take();
            slot.as_mut().unwrap().contacts = Default::default();
            self.layer = None;
            ui.ctx().request_repaint();
            return;
        }
        let camera = player.buttons.camera();
        let next = if let Some(action) = action {
            // Even repeating the same preset is a camera edit (app.js:5526).
            draft.project.mark();
            Some(camera.apply(action, 0.))
        } else {
            // app.js:3168-3170. Cube/Home do not mark a preset edit.
            selected.map(|[yaw, pitch]| oficina_parity::editor::view_preset::Camera {
                angles: [yaw, pitch, 0.],
                ..camera
            })
        };
        if let Some(next) = next.or_else(|| navigated.then_some(camera)) {
            player.buttons.set_camera(next);
            player
                .buttons
                .reframe(ui, &mut player.scene, &player.renderer, &player.mounting);
            self.layer = Some(prepare(ui, draft, outer));
            self.hint = None;
            ui.ctx().request_repaint();
            return;
        }
        if let Some((plane, point)) = hits.chosen.filter(|_| !change.suppress) {
            let revision = draft.project.revision;
            self.hint = None;
            self.confirmed = Some(draft.choose(point, plane, false, false).unwrap());
            assert!(
                draft.preview.is_none()
                    && draft.calculation_version == 8
                    && draft.project.revision == revision + 1
            );
            self.layer = None;
        }
    }
}
