//! Inspector with a visible timeline but no result (app.js:2624, 2892).
//! This path owns presentation preferences only. It has no stock, cursor,
//! safety monitor, output permission or authority to launch a simulation.
use super::{Change, Content, Display, Input, Inspector, Visibility};
use egui::{vec2, Align2, Color32, FontId, Rect, Role, Sense, Stroke, StrokeKind, Ui, WidgetInfo};
use oficina_parity::cam::whole_grid::Quality;

pub struct EmptyPreferences {
    pub visibility: Visibility,
    pub quality: Quality,
    pub display: Display,
    /// Last sim-note, preserved by clearSimulation even when G54 changed.
    pub note: String,
}

#[derive(Clone, Copy, Default)]
pub struct EmptyDisplay {
    pub scope: Option<Rect>,
    pub state: Option<Rect>,
    pub card: Option<Rect>,
    pub quality_label: Option<Rect>,
    pub quality: Option<Rect>,
    pub detail: Option<Rect>,
    pub lighting: Option<Rect>,
    pub scope_text: &'static str,
    pub state_text: &'static str,
    pub quality_focused: bool,
    pub quality_ring: bool,
    pub view_enabled: bool,
    pub machine_enabled: bool,
    pub inspect_enabled: bool,
    pub end_enabled: bool,
    pub selected_enabled: bool,
    pub quality_enabled: bool,
    pub material_enabled: bool,
    pub paths_enabled: bool,
    pub tool_enabled: bool,
}

impl Inspector {
    /// A real control change updates the retained settings. The host owns
    /// revision tracking and the lifetime of the inspector between openings.
    pub fn show_empty(
        &mut self,
        ui: &mut Ui,
        frame: Option<Rect>,
        prefs: &mut EmptyPreferences,
        contacts: &[Input],
    ) {
        let change = self.show_content(
            ui,
            frame,
            0.,
            prefs.visibility,
            Content::Empty(prefs),
            contacts,
        );
        match change {
            Some(Change::Paths) => prefs.visibility.paths = !prefs.visibility.paths,
            Some(Change::Tool) => prefs.visibility.tool = !prefs.visibility.tool,
            None => {}
            Some(_) => unreachable!("a disabled command produced an action"),
        }
    }

    pub(super) fn clear_empty_quality(&mut self, ui: &Ui) {
        self.empty_quality = Default::default();
        ui.memory_mut(|m| m.surrender_focus(ui.make_persistent_id("sim-quality")));
    }

    /// syncAssemblySimulation hides sim-region rather than replacing it with
    /// an empty selector. sim-quality still accepts input, but app.js:3001
    /// exits before rebuilding anything, leaving the generic detail intact.
    pub(super) fn empty_fields(&mut self, ui: &mut Ui, crop: Rect, prefs: &mut EmptyPreferences) {
        let l = self.layout;
        let lang = self.lighting.language;
        let base = crop.min - vec2(0., self.scroll.top);
        let row = |inset, y, h| {
            Rect::from_min_size(base + vec2(inset, y), vec2(crop.width() - 2. * inset, h))
        };
        let bottom = l.card_bottom(self.open);
        let d = &mut self.empty;
        d.scope = Some(row(l.padding(), l.size(53., 66.), 16.));
        d.state = Some(row(l.padding(), l.size(76., 89.), 15.));
        d.card = Some(row(l.padding(), l.card_top(), bottom - l.card_top()));
        d.lighting = Some(row(
            l.inset(),
            l.lighting() - 11.,
            bottom - l.lighting() - 2.,
        ));
        d.paths_enabled = ui.is_enabled();
        d.tool_enabled = ui.is_enabled();
        d.quality_enabled = ui.is_enabled();
        d.material_enabled = ui.is_enabled();

        let old_clip = ui.clip_rect();
        ui.set_clip_rect(old_clip.intersect(crop));
        let top = l.card_top() + 63. + l.control() + 35.;
        let rect = row(l.inset(), top + 23., l.control());
        d.quality_label = Some(row(l.inset(), top, 23. + l.control()));
        d.quality = Some(rect);
        let qualities = [Quality::Standard, Quality::Detail, Quality::Finish];
        let labels =
            ["Rápida", "Detalhada", "Acabamento · mais detalhe"].map(|name| lang.text(name));
        let field = self.empty_quality.show(
            ui,
            "sim-quality",
            rect,
            lang.text("Qualidade da remoção"),
            &labels,
            qualities.iter().position(|q| *q == prefs.quality),
        );
        if let Some(index) = field.choice {
            prefs.quality = qualities[index];
            ui.ctx().request_repaint();
        }
        d.quality_focused = field.response.has_focus();
        d.quality_ring = d.quality_focused && self.keyboard;
        if d.quality_ring {
            crate::region_fields::focus_ring(ui, rect);
        }

        self.finish.hide(ui);
        let inspect = Rect::from_min_size(rect.left_bottom() + vec2(0., 10.), rect.size());
        self.finish.rect = Some(inspect);
        disabled_button(
            ui,
            inspect,
            "sim-inspect",
            lang.text("Inspecionar acabamento"),
            true,
        );
        let text = lang
            .text("A qualidade altera apenas a simulação. O percurso e o G-code são preservados.");
        self.finish.description = text.to_owned();
        let mut job = egui::text::LayoutJob::simple(
            self.finish.description.clone(),
            FontId::proportional(10.),
            super::paint::MUTED,
            rect.width(),
        );
        job.sections[0].format.line_height = Some(15.);
        let galley = ui.painter().layout_job(job);
        let pos = inspect.left_bottom() + vec2(0., 10.);
        d.detail = Some(Rect::from_min_size(
            pos,
            vec2(rect.width(), galley.rows.len() as f32 * 15.),
        ));
        ui.painter().galley(pos, galley, super::paint::MUTED);

        self.end.note.clone_from(&prefs.note);
        self.end
            .show(ui, crop, self.scroll.top, self.open, lang, None, l);
        ui.set_clip_rect(old_clip);
    }
}

pub(super) fn disabled_button(ui: &Ui, rect: Rect, id: &str, label: &str, inspect: bool) {
    let id = ui.make_persistent_id(id);
    ui.memory_mut(|m| m.surrender_focus(id));
    ui.interact(rect, id, Sense::hover())
        .widget_info(|| WidgetInfo::labeled(Role::Button, false, label));
    let rgb = Color32::from_rgb;
    let (fill, border, ink) = if inspect {
        (rgb(48, 81, 106), rgb(111, 168, 209), rgb(224, 242, 255))
    } else {
        (rgb(35, 46, 50), rgb(53, 67, 71), rgb(225, 229, 234))
    };
    let mut p = ui.painter().clone();
    p.set_opacity(0.35);
    p.rect(rect, 5., fill, Stroke::new(1., border), StrokeKind::Inside);
    p.text(
        rect.center(),
        Align2::CENTER_CENTER,
        label,
        FontId::proportional(11.),
        ink,
    );
}
