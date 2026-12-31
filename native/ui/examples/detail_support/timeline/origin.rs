//! Isolated component probe on the first whole-stock shank stop. The draft
//! holds the original Player while picking. No copied stock or second clock.
//! The clip only qualifies the origin layer; there is no NC or file action.
use super::{super::host_trig, Player};
use egui::{vec2, Pos2, Rect, Ui};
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
    draft: Option<Draft>,
    pub layer: Option<StockScene>,
    pub confirmed: Option<Confirmation>,
    pub toggle: Option<Rect>,
    pub hint: Option<Hint>,
    pub focus: bool,
    pub over: Option<usize>,
    pub above: Vec<Rect>,
}

impl Probe {
    pub fn player(&self) -> Option<&Player> {
        self.draft.as_ref()?.preview.as_ref()
    }

    pub fn ui(&mut self, ui: &mut Ui, slot: &mut Option<Player>) {
        if self.confirmed.is_some() {
            return;
        }
        if self.draft.is_none() {
            let player = slot.as_mut().expect("original simulation");
            player.ui(ui);
            if !player.scene.cursor.as_ref().is_some_and(|c| c.paused()) {
                return;
            }
            let view = &player.scene.overlays.as_ref().unwrap().view;
            let [w, h] = view.viewport;
            let rect = Rect::from_min_size(Pos2::ZERO, vec2(w as f32, h as f32));
            let button = toggle(ui, rect, player.tablet, false);
            self.toggle = Some(button.rect);
            self.focus = button.has_focus();
            if !button.clicked() {
                return;
            }
            let mut camera = player.buttons.camera();
            let size = view.block.size;
            let mut draft = Draft {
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
                preview: slot.take(),
                geometry: None,
                project: ProjectChanges {
                    revision: 4,
                    dirty: true,
                },
                calculation_version: 7,
                picking: false,
            };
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
            assert_eq!(
                camera,
                p.buttons.camera(),
                "probe requires the original oblique camera"
            );
            let view = p.scene.overlays.as_ref().unwrap().view;
            assert_eq!(view.region, [0., size[0], 0., size[1]]);
            let outer = if p.tablet {
                ui.ctx().content_rect()
            } else {
                rect
            };
            self.above = vec![p.timeline.panel_rect(outer, p.tablet, &p.readout)];
            let zero = resolve_origin(size, &draft.parameters).unwrap();
            // model-top is not stock-top, even with a zero top margin.
            let layer = StockScene::prepare(
                ui,
                &p.renderer,
                view,
                &p.scene.playback,
                outer,
                p.tablet,
                zero.position,
                None,
                p.mounting[12..15].try_into().unwrap(),
            )
            .unwrap();
            self.layer = Some(layer);
            self.draft = Some(draft);
            ui.ctx().request_repaint();
            return;
        }

        let draft = self.draft.as_mut().unwrap();
        let player = draft.preview.as_ref().unwrap();
        let layer = self.layer.as_ref().unwrap();
        let outer = if player.tablet {
            ui.ctx().content_rect()
        } else {
            layer.canvas
        };
        layer.paint(ui);
        player.scene.paint_contact(ui.painter(), layer.canvas);
        let button = toggle(ui, outer, player.tablet, true);
        self.toggle = Some(button.rect);
        self.focus = button.has_focus();
        let hint = Hint::layout(outer, player.tablet);
        self.hint = Some(hint);
        if !player.tablet {
            hint.show(ui);
        }
        let hits = layer.targets.show_buttons(ui, outer, &self.above);
        self.over = hits.hovered;
        let footer = player.tablet && hint.show(ui);
        if button.clicked() || footer {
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
            self.draft = None;
            self.layer = None;
            ui.ctx().request_repaint();
            return;
        }
        if let Some((plane, point)) = hits.chosen {
            self.hint = None;
            self.confirmed = Some(draft.choose(point, plane, false, false).unwrap());
            assert!(
                draft.preview.is_none()
                    && draft.calculation_version == 8
                    && draft.project.revision == 5
            );
            self.layer = None;
        }
    }
}
