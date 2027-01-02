//! Classic layout of the original interface: header, project tabs, ribbon,
//! navigator, scene controls and operation panel. Every function receives
//! ready data and returns the controls it drew. It reads no project,
//! calculates nothing and opens no file.
//!
//! Positions and colours come from src/ui/workspace.css and style.css at
//! fe9df17, measured by tests/parity/tela/reference.cjs.
pub mod header;
pub mod icons;
pub mod inspector;
pub mod ribbon;
pub mod scene;
pub mod svg;
pub mod tablet;
pub mod tabs;
pub mod tree;

use crate::generate::BUTTON_FACE;
use egui::{
    epaint::TextShape,
    text::{LayoutJob, TextFormat, TextWrapping},
    vec2, Align, Color32, CursorIcon, EventFilter, FontFamily, FontId, Id, Key, Painter, Popup,
    Pos2, Rect, Response, Role, Sense, Stroke, StrokeKind, Ui, UiBuilder, WidgetInfo,
};

/// `button:disabled` of style.css.
pub const DISABLED: f32 = 0.35;
pub const TEXT: Color32 = rgb(225, 229, 234);
pub const NONE: Color32 = Color32::TRANSPARENT;
/// Advances here run up to a pixel longer than in the browser. Keep its line breaks.
pub(crate) const SLACK: f32 = 2.;
const FOCUS: Color32 = rgb(155, 211, 255);

pub const fn rgb(r: u8, g: u8, b: u8) -> Color32 {
    Color32::from_rgb(r, g, b)
}

pub fn regular(size: f32) -> FontId {
    FontId::proportional(size)
}

/// CSS weights 500 and 600.
pub fn medium(size: f32) -> FontId {
    FontId::new(size, FontFamily::Name("Segoe UI Semibold".into()))
}

/// CSS weights 700 and 900.
pub fn bold(size: f32) -> FontId {
    FontId::new(size, FontFamily::Name(BUTTON_FACE.into()))
}

/// A control drawn in this pass. The identifier is the command.
pub struct Hit {
    pub id: String,
    pub response: Response,
}

#[derive(Default)]
pub struct Hits(pub Vec<Hit>);

impl Hits {
    pub fn push(&mut self, id: impl Into<String>, response: &Response) {
        self.0.push(Hit {
            id: id.into(),
            response: response.clone(),
        });
    }

    pub fn clicked(&self) -> Option<&str> {
        self.0
            .iter()
            .find(|hit| hit.response.clicked())
            .map(|hit| hit.id.as_str())
    }
}

/// Text with the letter spacing and line height of the style sheet.
#[derive(Clone)]
pub struct Ink {
    pub font: FontId,
    pub color: Color32,
    pub spacing: f32,
    pub line: Option<f32>,
    pub align: Align,
}

impl Ink {
    pub fn new(font: FontId, color: Color32) -> Self {
        Self {
            font,
            color,
            spacing: 0.,
            line: None,
            align: Align::LEFT,
        }
    }

    pub fn spaced(mut self, spacing: f32) -> Self {
        self.spacing = spacing;
        self
    }

    pub fn lines(mut self, height: f32) -> Self {
        self.line = Some(height);
        self
    }

    pub fn centred(mut self) -> Self {
        self.align = Align::Center;
        self
    }

    pub fn faded(mut self, factor: f32) -> Self {
        self.color = self.color.gamma_multiply(factor);
        self
    }

    fn job(&self, text: &str, width: f32, rows: usize) -> LayoutJob {
        let format = TextFormat {
            font_id: self.font.clone(),
            color: self.color,
            extra_letter_spacing: self.spacing,
            line_height: self.line,
            ..Default::default()
        };
        let mut job = LayoutJob::single_section(text.to_owned(), format);
        job.halign = self.align;
        job.wrap = TextWrapping {
            max_width: width,
            max_rows: rows,
            ..Default::default()
        };
        job
    }

    pub fn width(&self, p: &Painter, text: &str) -> f32 {
        p.layout_job(self.job(text, f32::INFINITY, 1)).size().x
    }

    /// Height of the text wrapped in `width`.
    pub fn height(&self, p: &Painter, text: &str, width: f32) -> f32 {
        p.layout_job(self.job(text, width, usize::MAX)).size().y
    }

    /// One line centred vertically in the box. A longer text ends in an ellipsis.
    pub fn line(&self, p: &Painter, rect: Rect, text: &str) -> Rect {
        self.draw(p, rect, text, 1)
    }

    /// Wrapped text, also centred vertically in the box.
    pub fn block(&self, p: &Painter, rect: Rect, text: &str) -> Rect {
        self.draw(p, rect, text, usize::MAX)
    }

    fn draw(&self, p: &Painter, rect: Rect, text: &str, rows: usize) -> Rect {
        let galley = p.layout_job(self.job(text, rect.width() + SLACK, rows));
        let x = match self.align {
            Align::Min => rect.left(),
            Align::Center => rect.center().x,
            Align::Max => rect.right(),
        };
        let at = Pos2::new(x, rect.center().y - galley.size().y / 2.);
        let area = galley.rect.translate(at.to_vec2());
        p.add(TextShape::new(at, galley, self.color));
        area
    }
}

/// Box of a button in its three states.
#[derive(Clone, Copy)]
pub struct Skin {
    pub fill: Color32,
    pub border: Color32,
    pub hover: Color32,
    pub hover_border: Color32,
    pub radius: f32,
}

impl Skin {
    pub const fn flat(fill: Color32, border: Color32, radius: f32) -> Self {
        Self {
            fill,
            border,
            hover: fill,
            hover_border: border,
            radius,
        }
    }

    pub const fn hover(mut self, fill: Color32, border: Color32) -> Self {
        self.hover = fill;
        self.hover_border = border;
        self
    }

    pub fn paint(&self, p: &Painter, rect: Rect, active: bool, fade: f32) {
        let [fill, border] = if active {
            [self.hover, self.hover_border]
        } else {
            [self.fill, self.border]
        };
        p.rect(
            rect,
            self.radius,
            fill.gamma_multiply(fade),
            Stroke::new(1., border.gamma_multiply(fade)),
            StrokeKind::Inside,
        );
    }
}

/// A button without its drawing. The name is what assistive tools announce.
pub struct Spot<'a> {
    pub id: &'a str,
    pub rect: Rect,
    pub enabled: bool,
    pub name: &'a str,
    pub tip: &'a str,
}

impl Spot<'_> {
    pub fn add(&self, ui: &mut Ui, hits: &mut Hits) -> Response {
        let r = self.sense(ui, Role::Button, None);
        hits.push(self.id, &r);
        r
    }

    /// A tab, option or checkbox announces its state too.
    pub fn sense(&self, ui: &mut Ui, role: Role, selected: Option<bool>) -> Response {
        let mut child = ui.new_child(UiBuilder::new().max_rect(self.rect));
        if !self.enabled {
            child.disable();
        }
        // Only the selected tab takes the keyboard focus, like tabIndex in the page.
        let sense = if role == Role::Tab && selected == Some(false) {
            Sense::CLICK
        } else {
            Sense::click()
        };
        let r = child.interact(self.rect, Id::unique(("shell", self.id)), sense);
        r.widget_info(|| {
            let mut info = WidgetInfo::labeled(role, r.enabled(), self.name);
            info.selected = selected;
            info
        });
        if r.has_focus() && crate::view_buttons::keyboard_input(ui) {
            ui.painter().rect_stroke(
                self.rect.expand(1.),
                4.,
                Stroke::new(2., FOCUS),
                StrokeKind::Outside,
            );
        }
        let r = r.on_hover_cursor(if self.enabled {
            CursorIcon::PointingHand
        } else {
            CursorIcon::NotAllowed
        });
        if self.tip.is_empty() {
            r
        } else {
            r.on_hover_text(self.tip).on_disabled_hover_text(self.tip)
        }
    }
}

pub fn fade(enabled: bool) -> f32 {
    if enabled {
        1.
    } else {
        DISABLED
    }
}

/// Arrow of a closed select.
pub fn chevron(p: &Painter, rect: Rect, color: Color32) {
    let arrow = Rect::from_center_size(rect.right_center() - vec2(12., 0.), vec2(10., 10.));
    let stroke = Stroke::new(2.4, color);
    svg::paint(p, arrow, vec2(16., 16.), icons::CHEVRON, stroke, NONE);
}

/// A closed select and its list. Arrows change the value without opening it.
pub struct Select<'a> {
    pub spot: Spot<'a>,
    pub skin: Skin,
    pub ink: Ink,
    pub padding: f32,
    pub options: &'a [(&'a str, &'a str)],
    pub current: usize,
    pub fade: f32,
}

impl Select<'_> {
    pub fn show(&self, ui: &mut Ui, hits: &mut Hits) -> Option<usize> {
        let rect = self.spot.rect;
        let r = self.spot.add(ui, hits);
        let p = ui.painter().clone();
        let fade = if self.spot.enabled { 1. } else { self.fade };
        self.skin.paint(&p, rect, r.hovered(), fade);
        let mut text = rect.shrink2(vec2(self.padding, 0.));
        text.max.x -= 16.;
        let label = self.options.get(self.current).map_or("", |o| o.1);
        self.ink.clone().faded(fade).line(&p, text, label);
        let arrow = Rect::from_center_size(
            rect.right_center() - vec2(self.padding + 3., 0.),
            vec2(10., 10.),
        );
        let stroke = Stroke::new(2.4, self.ink.color.gamma_multiply(fade));
        svg::paint(&p, arrow, vec2(16., 16.), icons::CHEVRON, stroke, NONE);
        let count = self.options.len();
        let mut choice = None;
        if r.has_focus() {
            let arrows = EventFilter {
                vertical_arrows: true,
                ..Default::default()
            };
            ui.memory_mut(|m| m.set_focus_lock_filter(r.id, arrows));
        }
        if r.has_focus() && !Popup::is_id_open(ui.ctx(), Popup::default_response_id(&r)) {
            let step = ui.input(|i| {
                i32::from(i.key_pressed(Key::ArrowDown)) - i32::from(i.key_pressed(Key::ArrowUp))
            });
            let next = self.current as i32 + step;
            if step != 0 {
                choice = (0..count as i32).contains(&next).then_some(next as usize);
            }
        }
        Popup::menu(&r).width(rect.width()).gap(1.).show(|ui| {
            ui.spacing_mut().item_spacing.y = 0.;
            for (i, (id, label)) in self.options.iter().enumerate() {
                let r = ui.selectable_label(i == self.current, *label);
                hits.push(*id, &r);
                if r.clicked() {
                    choice = Some(i);
                }
            }
        });
        choice
    }
}
