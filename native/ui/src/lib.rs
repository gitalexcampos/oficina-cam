//! Shared tool inspector controls. The parent supplies geometry, labels and project units.
#![forbid(unsafe_code)]

use egui::{pos2, vec2, Align, Color32, FontId, Frame, Id, Key, Label, Layout, Pos2, Rect,
           RichText, Sense, Stroke, StrokeKind, TextEdit, Ui, UiBuilder};
use oficina_parity::cutting::{sync_facing, CuttingEdit, CuttingFields};
use oficina_parity::diameter::DiameterState;
pub use oficina_parity::layout::{tablet_layout, Preference, TabletLayout};

const PANEL: Color32 = Color32::from_rgb(48, 56, 68);
const LABEL: Color32 = Color32::from_rgb(198, 207, 219);
const FIELD: Color32 = Color32::from_rgb(36, 43, 53);
const BORDER: Color32 = Color32::from_rgb(89, 102, 119);
const TEXT: Color32 = Color32::from_rgb(236, 240, 246);

#[derive(Clone, Debug)]
pub struct ToolRow {
    pub diameter: DiameterState,
    fields: CuttingFields,
}

pub struct RowResponse {
    pub boxes: [Rect; 2],
    pub focus: Option<usize>,
    pub changed: [bool; 2],
}

impl ToolRow {
    /// Only the metric, pt-BR, flat face editor is covered by this slice.
    pub fn metric_face(mut fields: CuttingFields) -> Self {
        let diameter = DiameterState::new(&fields.diameter);
        sync_facing(&mut fields, CuttingEdit::Refresh, "flat");
        Self { diameter, fields }
    }

    pub fn values(&self) -> &CuttingFields {
        &self.fields
    }

    /// The two columns share the row allocated by the inspector grid.
    pub fn show(&mut self, ui: &mut Ui, grid: Rect, tablet: bool,
                labels: [&str; 2]) -> RowResponse {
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
            let mut value = if i == 0 { self.diameter.presentation_pt_br() }
                else { self.fields.flutes.clone() };
            let pasted = if i == 0 && has_focus {
                ui.input(|input| input.events.iter().find_map(|event| match event {
                    egui::Event::Paste(text) => Some(text.to_owned()),
                    _ => None,
                }))
            } else { None };
            if has_focus {
                ui.painter().rect_stroke(rect.expand(5.), 8., Stroke::new(3., Color32::from_gray(16)), StrokeKind::Inside);
            }
            ui.painter().rect(rect, 3., FIELD, Stroke::new(1., BORDER), StrokeKind::Inside);
            let mut inner = ui.new_child(UiBuilder::new().max_rect(rect)
                .layout(Layout::top_down(Align::Min)));
            inner.visuals_mut().selection.bg_fill = Color32::from_rgb(0, 51, 153);
            inner.visuals_mut().selection.stroke.color = Color32::WHITE;
            let mut editor = TextEdit::singleline(&mut value).id(id).font(FontId::proportional(size))
                .frame(Frame::NONE.inner_margin(egui::Margin::symmetric(9, 0)))
                .desired_width(width - 18.).min_size(rect.size()).align(egui::Align2::LEFT_CENTER)
                .text_color(TEXT).show(&mut inner);
            let r = egui::Response::clone(&editor.response).labelled_by(label.id);
            out.boxes[i] = r.rect;
            out.changed[i] = r.changed();
            if r.gained_focus() {
                editor.state.cursor.set_char_range(Some(egui::text::CCursorRange::select_all_str(&value)));
                editor.state.store(ui.ctx(), id);
            }
            if r.has_focus() {
                out.focus = Some(i);
            }
            let show_arrows = (i != 0 || self.diameter.input_type() == "number")
                && (r.has_focus() || r.hovered());
            let direction = if show_arrows {
                spinner(ui, id, rect, size, r.has_focus())
            } else if r.has_focus() {
                ui.input(|input| input.key_pressed(Key::ArrowUp) as i8 - input.key_pressed(Key::ArrowDown) as i8)
            } else { 0 };
            out.changed[i] |= direction != 0;
            if i == 0 {
                if r.gained_focus() {
                    self.diameter.focus();
                }
                if r.changed() {
                    if let Some(text) = pasted.filter(|s| s.contains(|c: char| !matches!(c, '0'..='9'|'.'|'e'|'E'|'+'|'-'))) {
                        self.diameter.paste(&text);
                    } else {
                        // A displayed comma is not by itself a typed expression.
                        let typed_comma = ui.input(|input| input.events.iter().any(|event| {
                            matches!(event, egui::Event::Text(s) if s.contains(','))
                        }));
                        if !typed_comma && self.diameter.input_type() == "number" {
                            value = value.replace(',', ".");
                        }
                        self.diameter.input(&value);
                    }
                }
                match direction {
                    1 => self.diameter.arrow_up(),
                    -1 => self.diameter.arrow_down(),
                    _ => {}
                }
                if r.lost_focus() {
                    self.diameter.blur();
                }
                if out.changed[i] {
                    self.fields.diameter = self.diameter.canonical().into();
                    sync_facing(&mut self.fields, CuttingEdit::Diameter, "flat");
                }
            } else if out.changed[i] {
                if direction != 0 {
                    let n = value.parse::<f64>().unwrap_or(0.);
                    let next = if direction > 0 { n.floor() + 1. } else { n.ceil() - 1. };
                    value = next.clamp(1., 12.).to_string();
                }
                self.fields.flutes = value;
                sync_facing(&mut self.fields, CuttingEdit::Flutes, "flat");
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
