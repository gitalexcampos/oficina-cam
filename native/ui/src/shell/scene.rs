//! Title bar of the scene, zero command, view buttons and gesture hint.
//! src/index.html and workspace.css. The readout, the legend and the cube
//! keep their own modules.
use super::{medium, regular, rgb, Hits, Ink, Skin, Spot, TEXT};
use crate::{
    localization::Language,
    view_buttons::{self, Buttons},
};
use egui::{pos2, vec2, Color32, Rect, Stroke, Ui, UiBuilder};

pub const TITLE: f32 = 35.;

pub struct Scene<'a> {
    pub lang: Language,
    pub model: &'a str,
    pub processor: &'a str,
    pub units: &'a str,
    pub enabled: bool,
}

impl Scene<'_> {
    pub fn title(&self, ui: &Ui, bar: Rect) {
        let p = ui.painter().with_clip_rect(bar);
        p.rect_filled(bar, 0., rgb(41, 46, 53));
        p.circle_filled(
            pos2(bar.left() + 18., bar.top() + 19.),
            3.,
            rgb(130, 196, 240),
        );
        let line = Rect::from_min_size(bar.min + vec2(30., 10.), vec2(bar.width() - 45., 15.));
        let mut x = line.right();
        let machine = Ink::new(regular(9.), rgb(188, 198, 212)).spaced(1.);
        let dot = Ink::new(regular(9.), rgb(82, 100, 102)).spaced(1.);
        let units = self.units.to_uppercase();
        for (i, text) in [units.as_str(), self.processor, "XYZ"]
            .into_iter()
            .enumerate()
        {
            if i > 0 {
                x -= 15.8;
                dot.line(&p, line.with_min_x(x), "•");
                x -= 11.5;
            }
            x -= machine.width(&p, text);
            machine.line(&p, line.with_min_x(x), text);
        }
        let room = line.with_max_x((x - 12.).max(line.left()));
        let end = Ink::new(medium(11.), TEXT).line(&p, room, self.model);
        let rest = Rect::from_min_max(pos2(end.right() + 3., room.top()), room.max);
        if rest.is_positive() {
            let view = format!("/ {}", self.lang.text("Vista 3D"));
            Ink::new(regular(11.), rgb(172, 182, 196)).line(&p, rest, &view);
        }
    }

    /// `#pick-zero` comes before the views in the Tab order. In a narrow
    /// viewport the whole group drops below the readout.
    pub fn views(&self, ui: &mut Ui, view: Rect, hits: &mut Hits) -> Buttons {
        let drop = if view.width() <= 680. { 89. } else { 0. };
        let view = view.with_min_y(view.top() + drop);
        let mut child = ui.new_child(UiBuilder::new().max_rect(view));
        if !self.enabled {
            child.disable();
        }
        let first = view_buttons::localized_layout(&child, view, self.lang)[0];
        let name = self.lang.text("Definir zero");
        let label = format!("⊙ {name}");
        let ink = Ink::new(regular(10.), rgb(201, 237, 171)).centred();
        let width = ink.width(child.painter(), &label) + 20.;
        let zero = Rect::from_min_size(
            pos2(first.left() - 4. - width, first.top()),
            vec2(width, 30.),
        );
        let spot = Spot {
            id: "pick-zero",
            rect: zero,
            enabled: false,
            name,
            tip: self
                .lang
                .text("Escolher o zero no topo ou na base do bloco"),
        };
        spot.add(&mut child, hits);
        let fill = Color32::from_rgba_unmultiplied(52, 60, 71, 232);
        let fade = super::DISABLED;
        Skin::flat(fill, rgb(124, 156, 103), 3.).paint(child.painter(), zero, false, fade);
        ink.faded(fade).line(child.painter(), zero, &label);
        view_buttons::show_localized(&mut child, view, false, self.lang)
    }

    pub fn hint(&self, ui: &Ui, view: Rect) {
        let p = ui.painter().with_clip_rect(view);
        let ink = Ink::new(regular(10.), rgb(165, 175, 187));
        let line = Rect::from_min_size(
            view.left_bottom() + vec2(16., -26.),
            vec2((view.width() - 200.).max(0.), 14.),
        );
        let mut x = line.left();
        for (i, key) in ["Esquerdo: girar", "Direito: pan", "Roda: zoom"]
            .into_iter()
            .enumerate()
        {
            if i > 0 {
                x += 10.7;
                x = ink.line(&p, line.with_min_x(x), "·").right() + 10.7;
            }
            x = ink
                .line(&p, line.with_min_x(x), self.lang.text(key))
                .right();
        }
    }

    /// Edge between the scene and the panel on its right.
    pub fn edge(ui: &Ui, x: f32, rect: Rect) {
        let edge = Stroke::new(1., rgb(100, 114, 134));
        ui.painter().vline(x + 0.5, rect.y_range(), edge);
    }
}
