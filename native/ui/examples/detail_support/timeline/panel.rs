//! Simulated fixed assembly, one unrotated instance filling the stock.
//! src/assembly/assembly-ui.js sync reads the oriented instance and the
//! assembly, never the shrinking material or the bounds of the selected tile.
use super::Player;
use egui::{vec2, Align2, Color32, FontFamily, FontId, Rect, Ui};
use oficina_project_probe::dimensions::Dimensions;
use oficina_ui::{
    timeline::TimelineResponse,
    workspace::dimensions::{Display, Readout},
};

pub(super) struct Panel {
    readout: Readout,
    dims: Dimensions,
    display: Display,
    speed: Rect,
    multiplier: u16,
    focus: u8,
    ring: bool,
}
impl Panel {
    pub fn single_instance(v: &[f64]) -> Self {
        let size = v[1..4].try_into().unwrap();
        assert_eq!(
            v[4..8],
            [0.; 4],
            "requires the fixed example without margins"
        );
        Self {
            readout: Readout::default(),
            dims: Dimensions {
                model: size,
                stock: size,
            },
            display: Display::default(),
            speed: Rect::NOTHING,
            multiplier: 0,
            focus: 0,
            ring: false,
        }
    }
    pub(super) fn restore_button_focus(&mut self, ui: &Ui) {
        self.readout.restore_button_focus(ui);
    }
    pub(super) fn display(&self) -> Display {
        self.display
    }
    pub(super) fn description(&self) -> &str {
        self.readout.description()
    }
    pub fn set_unit(
        &mut self,
        unit: oficina_parity::editor::detail_readout::display_unit::DisplayUnit,
    ) {
        self.readout.set_unit(unit);
    }
    pub fn dimensions(&mut self, ui: &Ui, view: Rect, tablet: bool) {
        self.display = self.readout.show(ui, view, tablet, self.dims);
    }
    pub fn occluders(&self, legend: Option<Rect>, hint: Option<Rect>) -> [Option<Rect>; 4] {
        [self.display.group, self.display.button, legend, hint]
    }

    pub fn observe(&mut self, r: &TimelineResponse) {
        self.speed = r.speed;
        self.multiplier = r.multiplier;
        let d = &self.display;
        self.focus = if d.button_focus {
            1
        } else if d.group_focus {
            2
        } else {
            match r.focus {
                Some("sim-speed") => 3,
                Some("sim-timeline-reset") => 4,
                Some("sim-reset") => 5,
                None => 0,
                Some(_) => 6,
            }
        };
        self.ring = d.keyboard_ring || r.keyboard_ring;
    }
}
impl Player {
    pub fn legend(&self) -> Vec<f64> {
        let d = &self.legend_state;
        let mut values = vec![];
        for r in [d.panel, d.label, d.checkbox] {
            values.extend(r.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }));
        }
        values.extend([
            f64::from(self.legend.visible_planes()),
            f64::from(d.focused),
            f64::from(d.ring),
        ]);
        let overlay = self.scene.overlays.as_ref().unwrap();
        let projection = overlay.view.camera().unwrap();
        let material = self.scene.playback.material();
        let cursor = self.scene.cursor.as_ref().unwrap();
        values.extend(self.buttons.projection());
        values.extend(projection.project(cursor.position()));
        values.extend(projection.project([0.; 3]));
        values.extend([
            cursor.time(),
            material.revision() as f64,
            material.removed(),
            f64::from(cursor.paused()),
        ]);
        values.extend(overlay.plane_boxes());
        values
    }
    pub fn measures(&self) -> &str {
        self.panel.readout.description()
    }
    pub fn panel(&self) -> Vec<f64> {
        let p = &self.panel;
        let d = &p.display;
        let rect = |r: Option<Rect>| {
            r.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            })
        };
        let mut v = Vec::new();
        v.extend(rect(d.button));
        v.extend(rect(d.group));
        v.push(d.expanded.map_or(-1., f64::from));
        v.extend(rect(Some(p.speed)));
        v.extend([
            f64::from(p.multiplier),
            f64::from(p.focus),
            f64::from(p.ring),
        ]);
        let cursor = self.scene.cursor.as_ref().unwrap();
        let material = self.scene.playback.material();
        v.extend([
            cursor.time(),
            material.revision() as f64,
            material.removed(),
            f64::from(cursor.paused()),
        ]);
        v.extend(self.buttons.projection());
        v
    }
}

/// Only the three pt-BR, 1x host profiles measured by region-drag.cjs:
/// classic with a fine pointer and tablets with a coarse primary pointer.
/// On these tablets the open player also hides the touch hint (tablet.css:447).
pub(super) fn mouse_hint(ui: &Ui, view: Rect, coarse: bool) -> Option<Rect> {
    if coarse {
        return None;
    }
    let font = FontId::new(10., FontFamily::Name(oficina_ui::timeline::BODY.into()));
    let origin = view.left_bottom() + vec2(16., -26.);
    let rect = Rect::from_min_size(origin, vec2(217.515625, 14.));
    // Inline advances for Segoe UI, with both 8 px margins on each separator.
    // With this font at 10px, egui's centered glyphs sit one pixel lower
    // than the CSS line. Move the glyphs only, leaving the hit area unchanged.
    // Paint beneath the floating timeline, including the partially covered end.
    for (dx, text) in [
        (0., "Esquerdo: girar "),
        (77.3125, "·"),
        (87.484375, " Direito: pan "),
        (152.3125, "·"),
        (162.484375, " Roda: zoom"),
    ] {
        ui.painter().text(
            rect.left_center() + vec2(dx, -1.),
            Align2::LEFT_CENTER,
            text,
            font.clone(),
            Color32::from_rgb(165, 175, 187),
        );
    }
    Some(rect)
}
