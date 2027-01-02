//! Column of a panel page: labels, fields, boxes and hints, from top to
//! bottom. A label in another language may take two lines and push its field.
use super::super::{medium, regular, rgb, Hits, Ink, Skin, Spot, SLACK, TEXT};
use crate::localization::Language;
use egui::{epaint::RectShape, vec2, Color32, Painter, Pos2, Rect, Shape, Stroke, StrokeKind, Ui};

const FIELD: Color32 = rgb(36, 43, 53);
const FIELD_BORDER: Color32 = rgb(89, 102, 119);
pub const FIELD_TEXT: Color32 = rgb(236, 240, 246);
pub const LABEL: Color32 = rgb(198, 207, 219);
const HINT: Color32 = rgb(170, 185, 202);
/// A field waiting for its command. The browser fades a disabled select to this.
pub const WAITING: f32 = 0.7;

/// Value of a field, and whether it is a list.
pub enum Value<'a> {
    Text(String),
    Choice(&'a str),
}

pub type Field<'a> = (&'a str, &'a str, Value<'a>);

pub struct Page<'a> {
    pub ui: &'a mut Ui,
    pub hits: &'a mut Hits,
    pub lang: Language,
    pub p: Painter,
    pub touch: bool,
    left: f32,
    pub width: f32,
    pub y: f32,
}

/// Disabled field without its text.
pub fn entry(ui: &mut Ui, hits: &mut Hits, id: &str, rect: Rect, label: &str, value: &str) {
    let name = format!("{label} {value}");
    let spot = Spot {
        id,
        rect,
        enabled: false,
        name: &name,
        tip: "",
    };
    spot.add(ui, hits);
    let skin = Skin::flat(FIELD, FIELD_BORDER, 3.);
    skin.paint(ui.painter(), rect, false, WAITING);
}

impl<'a> Page<'a> {
    pub fn new(ui: &'a mut Ui, hits: &'a mut Hits, lang: Language, touch: bool) -> Self {
        let area = ui.max_rect();
        let (pad, edge) = if touch { (13., 25.) } else { (15., 30.) };
        let top = if touch { 12. } else { 15. };
        Self {
            p: ui.painter().clone(),
            left: area.left() + pad,
            width: area.width() - edge,
            y: area.top() + top,
            touch,
            ui,
            hits,
            lang,
        }
    }

    pub fn rect(&self, x: f32, y: f32, width: f32, height: f32) -> Rect {
        Rect::from_min_size(Pos2::new(self.left + x, self.y + y), vec2(width, height))
    }

    /// Move down. The scroll area covers the space and the padding below it.
    pub fn skip(&mut self, height: f32) {
        self.y += height;
        let end = Pos2::new(self.left, self.y + 15.);
        self.ui
            .expand_to_include_rect(Rect::from_min_size(end, vec2(1., 0.)));
    }

    pub fn title(&mut self, key: &'static str) {
        let rect = self.rect(0., 0., self.width, 17.);
        Ink::new(medium(13.), TEXT).line(&self.p, rect, self.lang.text(key));
        self.skip(32.);
    }

    /// Returns the height taken by the label and its field.
    fn field(&mut self, x: f32, width: f32, size: f32, field: &Field) -> f32 {
        let (id, key, value) = field;
        let label = self.lang.translated(key).to_owned();
        let ink = Ink::new(regular(size), LABEL);
        let high = ink.height(&self.p, &label, width + SLACK).round();
        ink.block(&self.p, self.rect(x, 0., width, high), &label);
        let gap = if self.touch {
            6.
        } else if size == 12. {
            7.
        } else {
            5.
        };
        let (text, list) = match value {
            Value::Text(text) => (text.as_str(), false),
            Value::Choice(text) => (*text, true),
        };
        let tall = match (self.touch, list && size == 12.) {
            (true, _) => 44.,
            (false, true) => 37.,
            (false, false) => 35.,
        };
        let rect = self.rect(x, high + gap, width, tall);
        entry(self.ui, self.hits, id, rect, &label, text);
        let text_size = if self.touch && !list { 16. } else { 13. };
        let ink = Ink::new(regular(text_size), FIELD_TEXT).faded(WAITING);
        let mut inner = rect.shrink2(vec2(if list { 13. } else { 9. }, 0.));
        if list {
            inner.max.x -= 14.;
            super::super::chevron(&self.p, rect, ink.color);
        }
        ink.line(&self.p, inner, text);
        high + gap + tall
    }

    /// One field in the whole width.
    pub fn wide(&mut self, field: Field) {
        let high = self.field(0., self.width, 12., &field);
        self.skip(high);
    }

    /// Field of the library and preset boxes, with a smaller label.
    pub fn slim(&mut self, field: Field) {
        let high = self.field(0., self.width, 11., &field);
        self.skip(high);
    }

    pub fn pair(&mut self, fields: [Field; 2]) {
        let width = (self.width - 10.) / 2.;
        let [a, b] = fields;
        // `align-items:end` on tablets: the fields share their bottom line.
        let mut lift = [0.; 2];
        if self.touch {
            let ink = Ink::new(regular(12.), LABEL);
            let high = [&a, &b].map(|field| {
                let label = self.lang.translated(field.1);
                ink.height(&self.p, label, width + SLACK).round()
            });
            lift = [(high[1] - high[0]).max(0.), (high[0] - high[1]).max(0.)];
        }
        self.y += lift[0];
        let a = self.field(0., width, 12., &a) + lift[0];
        self.y += lift[1] - lift[0];
        let b = self.field(width + 10., width, 12., &b) + lift[1];
        self.y -= lift[1];
        self.skip(a.max(b));
    }

    pub fn hint(&mut self, text: &str) {
        let ink = Ink::new(regular(11.), HINT).lines(17.6);
        let high = ink.height(&self.p, text, self.width + SLACK);
        ink.block(&self.p, self.rect(0., 0., self.width, high), text);
        self.skip(high);
    }

    /// `.origin-summary`.
    pub fn summary(&mut self, text: &str) {
        let ink = Ink::new(regular(11.), rgb(194, 227, 251)).lines(18.7);
        let width = self.width - 24.;
        let high = ink.height(&self.p, text, width + SLACK);
        let rect = self.rect(0., 0., self.width, high + 20.);
        self.p.rect_filled(rect, 0., rgb(41, 61, 80));
        let edge = rect.with_max_x(rect.left() + 2.);
        self.p.rect_filled(edge, 0., rgb(121, 191, 234));
        ink.block(&self.p, self.rect(12., 10., width, high), text);
        self.skip(high + 20.);
    }

    /// Box of a group, drawn below its content. The accent is the thick left
    /// border of `.height-limit`, which also moves the content.
    pub fn framed(
        &mut self,
        skin: Skin,
        accent: Option<Color32>,
        pad: f32,
        add: impl FnOnce(&mut Self),
    ) {
        let (top, left, width) = (self.y, self.left, self.width);
        let below = [self.p.add(Shape::Noop), self.p.add(Shape::Noop)];
        let edge = if accent.is_some() { 2. } else { 0. };
        self.left += pad + edge;
        self.width -= 2. * pad + edge;
        self.skip(pad);
        add(self);
        self.skip(pad);
        (self.left, self.width) = (left, width);
        let rect = Rect::from_min_max(Pos2::new(left, top), Pos2::new(left + width, self.y));
        let border = Stroke::new(1., skin.border);
        let shape = RectShape::new(rect, skin.radius, skin.fill, border, StrokeKind::Inside);
        self.p.set(below[0], shape);
        if let Some(color) = accent {
            let edge = rect.with_max_x(rect.left() + 3.);
            self.p.set(below[1], RectShape::filled(edge, 3., color));
        }
    }

    /// Two buttons side by side. Returns the height of the row.
    pub fn buttons(&mut self, gap: f32, pad: f32, list: [Option<Button>; 2]) -> f32 {
        let width = (self.width - gap) / 2.;
        let ink = |color| Ink::new(regular(11.), color).centred();
        let mut high: f32 = 15.;
        for button in list.iter().flatten() {
            let text = ink(button.color).height(&self.p, &button.label(), width - 14.);
            high = high.max(text.round());
        }
        let minimum = if self.touch { 44. } else { 0. };
        let high = (high + pad).max(minimum);
        for (i, button) in list.into_iter().enumerate() {
            let Some(button) = button else { continue };
            let rect = self.rect((width + gap) * i as f32, 0., width, high);
            let spot = Spot {
                id: button.id,
                rect,
                enabled: false,
                name: button.text,
                tip: button.tip,
            };
            spot.add(self.ui, self.hits);
            let fade = super::super::DISABLED;
            button.skin.paint(&self.p, rect, false, fade);
            let inner = rect.shrink2(vec2(7., 0.));
            ink(button.color)
                .faded(fade)
                .block(&self.p, inner, &button.label());
        }
        high
    }
}

impl Button<'_> {
    fn label(&self) -> String {
        format!("{} {}", self.mark, self.text).trim().to_owned()
    }
}

/// A command of the page that still waits for the client.
pub struct Button<'a> {
    pub id: &'a str,
    /// Symbol before the text, outside the catalog.
    pub mark: &'a str,
    pub text: &'a str,
    pub tip: &'a str,
    pub skin: Skin,
    pub color: Color32,
}
