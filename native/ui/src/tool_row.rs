//! Two-column tool inspector. Labels come from the host, state from the shared editor.
use crate::spinner::{spinner, touch_hover};
use egui::{
    vec2, Align, Color32, FontId, Frame, Id, Key, Label, Layout, Rect, RichText, Stroke,
    StrokeKind, TextEdit, Ui, UiBuilder,
};
use oficina_parity::editor::facing::{DiameterEdit, FacingEditor};

const PANEL: Color32 = Color32::from_rgb(48, 56, 68);
const LABEL: Color32 = Color32::from_rgb(198, 207, 219);
const FIELD: Color32 = Color32::from_rgb(36, 43, 53);
const BORDER: Color32 = Color32::from_rgb(89, 102, 119);
const TEXT: Color32 = Color32::from_rgb(236, 240, 246);

pub struct RowResponse {
    pub boxes: [Rect; 2],
    pub focus: Option<usize>,
    pub changed: [bool; 2],
}

/// The two columns share the row allocated by the inspector grid.
pub fn tool_row(
    state: &mut FacingEditor,
    ui: &mut Ui,
    grid: Rect,
    tablet: bool,
    labels: [&str; 2],
) -> RowResponse {
    let (line, gap, height, size) = if tablet {
        (16.1875, 6., 44., 16.)
    } else {
        (16., 7., 35., 13.)
    };
    let width = (grid.width() - 10.) / 2.;
    let mut out = RowResponse {
        boxes: [Rect::NOTHING; 2],
        focus: None,
        changed: [false; 2],
    };
    ui.painter().rect_filled(grid.expand(6.), 0., PANEL);
    for i in 0..2 {
        // The same field in both layouts. Changing the format keeps its focus.
        let id = Id::unique(("tool-row", ["diameter", "flutes"][i]));
        let pos = grid.min + vec2((width + 10.) * i as f32, 0.);
        let label_rect = Rect::from_min_size(pos, vec2(width, line));
        let rect = Rect::from_min_size(pos + vec2(0., line + gap), vec2(width, height));
        let mut label_ui = ui.new_child(
            UiBuilder::new()
                .max_rect(label_rect)
                .layout(Layout::left_to_right(Align::Center)),
        );
        let label = label_ui.add(
            Label::new(
                RichText::new(labels[i])
                    .font(FontId::proportional(12.))
                    .color(LABEL),
            )
            .selectable(false)
            .halign(Align::Min),
        );
        let has_focus = ui.memory(|m| m.has_focus(id));
        let mut value = if i == 0 {
            state.diameter().presentation_pt_br()
        } else {
            state.values().flutes.clone()
        };
        let pasted = if i == 0 && has_focus {
            ui.input(|input| {
                input.events.iter().find_map(|event| match event {
                    egui::Event::Paste(text) => Some(text.to_owned()),
                    _ => None,
                })
            })
        } else {
            None
        };
        if has_focus {
            ui.painter().rect_stroke(
                rect.expand(5.),
                8.,
                Stroke::new(3., Color32::from_gray(16)),
                StrokeKind::Inside,
            );
        }
        ui.painter()
            .rect(rect, 3., FIELD, Stroke::new(1., BORDER), StrokeKind::Inside);
        let mut inner = ui.new_child(
            UiBuilder::new()
                .max_rect(rect)
                .layout(Layout::top_down(Align::Min)),
        );
        inner.visuals_mut().selection.bg_fill = Color32::from_rgb(0, 51, 153);
        inner.visuals_mut().selection.stroke.color = Color32::WHITE;
        let mut editor = TextEdit::singleline(&mut value)
            .id(id)
            .font(FontId::proportional(size))
            .frame(Frame::NONE.inner_margin(egui::Margin::symmetric(9, 0)))
            .desired_width(width - 18.)
            .min_size(rect.size())
            .align(egui::Align2::LEFT_CENTER)
            .text_color(TEXT)
            .show(&mut inner);
        let r = egui::Response::clone(&editor.response).labelled_by(label.id);
        out.boxes[i] = r.rect;
        out.changed[i] = r.changed();
        if r.gained_focus() {
            editor
                .state
                .cursor
                .set_char_range(Some(egui::text::CCursorRange::select_all_str(&value)));
            editor.state.store(ui.ctx(), id);
        }
        if r.has_focus() {
            out.focus = Some(i);
        }
        let touched = tablet && touch_hover(ui, id, rect);
        // The arrow has its own hit area over the text field. Keep it registered
        // when the pointer crosses onto it and the edit loses hover.
        let show_arrows = (i != 0 || state.diameter().input_type() == "number")
            && (r.has_focus() || ui.rect_contains_pointer(rect) || touched);
        let direction = if show_arrows {
            spinner(ui, id, rect, size, r.has_focus())
        } else if r.has_focus() {
            ui.input(|input| {
                input.key_pressed(Key::ArrowUp) as i8 - input.key_pressed(Key::ArrowDown) as i8
            })
        } else {
            0
        };
        out.changed[i] |= direction != 0;
        if i == 0 {
            if r.gained_focus() {
                state.edit_diameter(DiameterEdit::Focus);
            }
            if r.changed() {
                if let Some(text) = pasted.filter(|s| {
                    s.contains(|c: char| !matches!(c, '0'..='9' | '.' | 'e' | 'E' | '+' | '-'))
                }) {
                    state.edit_diameter(DiameterEdit::Paste(&text));
                } else {
                    // A displayed comma is not by itself a typed expression.
                    let typed_comma = ui.input(|input| {
                        input
                            .events
                            .iter()
                            .any(|event| matches!(event, egui::Event::Text(s) if s.contains(',')))
                    });
                    if !typed_comma && state.diameter().input_type() == "number" {
                        value = value.replace(',', ".");
                    }
                    state.edit_diameter(DiameterEdit::Input(&value));
                }
            }
            match direction {
                1 => state.edit_diameter(DiameterEdit::Up),
                -1 => state.edit_diameter(DiameterEdit::Down),
                _ => {}
            }
            if r.lost_focus() {
                state.edit_diameter(DiameterEdit::Blur);
            }
        } else {
            if r.changed() {
                state.edit_flutes(value);
            }
            if direction != 0 {
                state.step_flutes(direction > 0);
            }
        }
    }
    out
}
