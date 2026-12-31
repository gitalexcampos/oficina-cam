//! Isolated acceptance harness. Only the ported fields and the actual command
//! are shown. The fixture supplies all other resolved, non-editable fields.
//! This is not a project editor and never authorizes simulation or output.
#[path = "../scene_support/face.rs"]
#[allow(dead_code)]
mod face;
use egui::{pos2, vec2, FontData, FontDefinitions, FontFamily, Rect};
use oficina_parity::cam::cutting::CuttingFields;
use oficina_ui::{
    generate::{generate_button, BUTTON_FACE},
    tablet_layout, FacingEditor, Preference,
};

pub fn fonts(ctx: &egui::Context, normal: Vec<u8>, bold: Vec<u8>) {
    let mut f = FontDefinitions::empty();
    f.font_data
        .insert("Segoe UI".into(), FontData::from_owned(normal).into());
    f.font_data
        .insert(BUTTON_FACE.into(), FontData::from_owned(bold).into());
    for family in [FontFamily::Proportional, FontFamily::Monospace] {
        f.families.insert(family, vec!["Segoe UI".into()]);
    }
    f.families.insert(
        FontFamily::Name(BUTTON_FACE.into()),
        vec![BUTTON_FACE.into(), "Segoe UI".into()],
    );
    ctx.set_fonts(f);
}

pub struct CommandProbe {
    editor: FacingEditor,
    fixture: Vec<u8>,
    touch: bool,
    focus: Option<usize>,
    outcome: Option<Result<Vec<u8>, String>>,
}

impl CommandProbe {
    pub fn new(touch: bool, fixture: Vec<u8>) -> Self {
        Self {
            editor: FacingEditor::metric_face(CuttingFields {
                diameter: "4".into(),
                flutes: "2".into(),
                feed: "1800".into(),
                rpm: "15000".into(),
                ..Default::default()
            }),
            fixture,
            touch,
            focus: None,
            outcome: None,
        }
    }

    pub fn ui(&mut self, ui: &mut egui::Ui) {
        let screen = ui.ctx().content_rect();
        let layout = tablet_layout(
            self.touch,
            screen.width() as u32,
            screen.height() as u32,
            Preference::Auto,
        );
        let (panel, pad, top, height, footer, y, bh) =
            match (screen.width() as u32, screen.height() as u32, layout.active) {
                (1440, 900, false) => (360., 15., 351.6875, 58., 10., 757.40625, 32.),
                (1024, 768, true) => (layout.editor as f32, 12., 313., 66.1875, 8., 614.40625, 44.),
                (768, 1024, true) => (layout.editor as f32, 12., 313., 66.1875, 8., 870.40625, 44.),
                _ => return,
            };
        let x = screen.right() - panel + 1.;
        let grid = Rect::from_min_size(pos2(x + pad, top), vec2(panel - 2. * pad - 1., height));
        let response = oficina_ui::tool_row(
            &mut self.editor,
            ui,
            grid,
            layout.active,
            ["Diâmetro · mm", "Número de cortes"],
        );
        self.focus = response.focus;
        if response.changed.iter().any(|b| *b) {
            self.outcome = None;
        }
        let rect = Rect::from_min_size(
            pos2(x + footer, y),
            vec2((panel - 2. * footer - 7.) / 2., bh),
        );
        ui.painter()
            .rect_filled(rect.expand(3.), 0., egui::Color32::from_rgb(44, 52, 64));
        let button = generate_button(ui, rect, "Calcular percurso →");
        if button.clicked() {
            button.surrender_focus();
            self.outcome = Some(
                face::resolve(&self.fixture, Some(&self.editor))
                    .and_then(|preview| face::transfer(&preview)),
            );
        }
    }

    pub fn output(&self) -> &[u8] {
        match &self.outcome {
            Some(Ok(data)) => data,
            _ => &[],
        }
    }

    pub fn state(&self) -> String {
        let outcome = match &self.outcome {
            None => "idle",
            Some(Ok(_)) => "ok",
            Some(Err(msg)) => msg.as_str(),
        };
        format!(
            "{}|{}|{:?}|{}",
            self.editor.diameter().number(),
            self.editor.values().flutes,
            self.focus,
            outcome
        )
    }
}
