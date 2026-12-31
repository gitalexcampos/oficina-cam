//! Shared tool inspector controls. The parent supplies geometry, labels and project units.
#![forbid(unsafe_code)]

use egui::{pos2, vec2, Align, Color32, FontId, Frame, Id, Key, Label, Layout, Pos2, Rect,
           RichText, Sense, Stroke, StrokeKind, TextEdit, Ui, UiBuilder};
use oficina_parity::length::{format_length, parse_length};
pub use oficina_parity::layout::{tablet_layout, Preference, TabletLayout};

const PANEL: Color32 = Color32::from_rgb(48, 56, 68);
const LABEL: Color32 = Color32::from_rgb(198, 207, 219);
const FIELD: Color32 = Color32::from_rgb(36, 43, 53);
const BORDER: Color32 = Color32::from_rgb(89, 102, 119);
const TEXT: Color32 = Color32::from_rgb(236, 240, 246);

#[derive(Clone, Debug)]
pub struct ToolRow {
    pub diameter: String,
    pub flutes: String,
}

pub struct RowResponse {
    pub boxes: [Rect; 2],
    pub focus: Option<usize>,
    pub changed: [bool; 2],
}

impl ToolRow {
    pub fn diameter_mm(&self, unit: &str) -> f64 {
        parse_length(&self.diameter, unit)
    }

    /// The two columns share the row allocated by the inspector grid.
    pub fn show(&mut self, ui: &mut Ui, grid: Rect, tablet: bool,
                labels: [&str; 2], unit: &str, decimal: char) -> RowResponse {
        let (line, gap, height, size) = if tablet {
            (16.1875, 6., 44., 16.)
        } else {
            (16., 7., 35., 13.)
        };
        let width = (grid.width() - 10.) / 2.;
        let mut out = RowResponse { boxes: [Rect::NOTHING; 2], focus: None, changed: [false; 2] };
        ui.painter().rect_filled(grid.expand(6.), 0., PANEL);
        for i in 0..2 {
            let id = ui.make_persistent_id(["diameter", "flutes"][i]);
            let pos = grid.min + vec2((width + 10.) * i as f32, 0.);
            let label_rect = Rect::from_min_size(pos, vec2(width, line));
            let rect = Rect::from_min_size(pos + vec2(0., line + gap), vec2(width, height));
            let mut label_ui = ui.new_child(UiBuilder::new().max_rect(label_rect)
                .layout(Layout::left_to_right(Align::Center)));
            let label = label_ui.add(Label::new(RichText::new(labels[i])
                .font(FontId::proportional(12.)).color(LABEL)).selectable(false).halign(Align::Min));
            let has_focus = ui.memory(|m| m.has_focus(id));
            let ctrl = if i == 0 { &mut self.diameter } else { &mut self.flutes };
            if has_focus {
                ui.painter().rect_stroke(rect.expand(5.), 8., Stroke::new(3., Color32::from_gray(16)), StrokeKind::Inside);
            }
            ui.painter().rect(rect, 3., FIELD, Stroke::new(1., BORDER), StrokeKind::Inside);
            let mut inner = ui.new_child(UiBuilder::new().max_rect(rect)
                .layout(Layout::top_down(Align::Min)));
            inner.visuals_mut().selection.bg_fill = Color32::from_rgb(0, 51, 153);
            inner.visuals_mut().selection.stroke.color = Color32::WHITE;
            let mut editor = TextEdit::singleline(ctrl).id(id).font(FontId::proportional(size))
                .frame(Frame::NONE.inner_margin(egui::Margin::symmetric(9, 0)))
                .desired_width(width - 18.).min_size(rect.size()).align(egui::Align2::LEFT_CENTER)
                .text_color(TEXT).show(&mut inner);
            let r = egui::Response::clone(&editor.response).labelled_by(label.id);
            out.boxes[i] = r.rect;
            out.changed[i] = r.changed();
            if r.gained_focus() {
                editor.state.cursor.set_char_range(Some(egui::text::CCursorRange::select_all_str(ctrl)));
                editor.state.store(ui.ctx(), id);
            }
            if r.has_focus() {
                out.focus = Some(i);
            }
            if i == 0 && r.lost_focus() {
                let mm = parse_length(ctrl, unit);
                if mm.is_finite() {
                    *ctrl = format_length(mm, unit).replace('.', &decimal.to_string());
                }
            }
            if r.has_focus() || r.hovered() {
                let direction = spinner(ui, id, rect, size, r.has_focus());
                if direction != 0 {
                    let step = if i == 0 { 0.1 } else { 1. };
                    let current = if i == 0 { parse_length(ctrl, unit) }
                        else { ctrl.parse::<f64>().unwrap_or(f64::NAN) };
                    if current.is_finite() {
                        *ctrl = format_length(current + direction as f64 * step, if i == 0 {unit} else {"mm"});
                        out.changed[i] = true;
                    }
                }
            }
        }
        out
    }
}

fn spinner(ui: &mut Ui, id: Id, rect: Rect, size: f32, focused: bool) -> i8 {
    let center = pos2(rect.max.x - 9. - size / 2., rect.center().y);
    let half = (size * 0.67).round();
    let bounds = Rect::from_center_size(center, vec2(size, half * 2.));
    let mut value = 0;
    ui.painter().rect_filled(bounds, 0., Color32::from_gray(44));
    for (dir, key) in [(1_i8, Key::ArrowUp), (-1, Key::ArrowDown)] {
        let sign = dir as f32;
        let c = center - vec2(0., half / 2. * sign);
        let area = Rect::from_center_size(c, vec2(size, half));
        let hit = ui.interact(area, id.with(dir), Sense::CLICK);
        if hit.clicked() || (focused && ui.input(|input| input.key_pressed(key))) {
            ui.memory_mut(|m| m.request_focus(id));
            value = dir;
        }
        let triangle: Vec<Pos2> = vec![c + vec2(-3.5, sign*2.), c + vec2(3.5, sign*2.), c - vec2(0., sign*2.5)];
        ui.painter().add(egui::Shape::convex_polygon(triangle, Color32::from_gray(164), Stroke::NONE));
    }
    value
}
