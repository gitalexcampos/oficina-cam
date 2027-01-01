//! Isolated acceptance harness for the ported fields, command and optional
//! live GPU layers. The fixture supplies all other resolved, non-editable fields.
//! This is not a project editor and never authorizes simulation or output.
#[cfg(feature = "inspector-scene")]
mod canvas;
#[cfg(feature = "client")]
pub mod client;
#[path = "../scene_support/face.rs"]
#[allow(dead_code)]
pub(crate) mod face;
#[cfg(feature = "inspector-scene")]
mod framing;
#[cfg(feature = "client")]
mod navigation;
#[cfg(feature = "inspector-project")]
mod operation;
#[cfg(feature = "inspector-reopen")]
pub mod reopen;
#[cfg(feature = "inspector-save")]
pub mod save;
#[cfg(feature = "client")]
mod xy;
use egui::{pos2, vec2, FontData, FontDefinitions, FontFamily, Rect};
use oficina_parity::cam::cutting::CuttingFields;
use oficina_ui::{
    generate::{generate_button, BUTTON_FACE},
    tablet_layout, FacingEditor, Preference,
};

pub fn fonts(
    ctx: &egui::Context,
    normal: Vec<u8>,
    bold: Vec<u8>,
    labels: Option<Vec<u8>>,
    semibold: Option<Vec<u8>>,
) {
    fonts_with_symbols(ctx, normal, bold, labels, semibold, None)
}

pub fn fonts_with_symbols(
    ctx: &egui::Context,
    normal: Vec<u8>,
    bold: Vec<u8>,
    labels: Option<Vec<u8>>,
    semibold: Option<Vec<u8>>,
    symbols: Option<Vec<u8>>,
) {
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
    if let Some(bytes) = labels {
        let name = "Viewport bold";
        f.font_data
            .insert(name.into(), FontData::from_owned(bytes).into());
        f.families
            .insert(FontFamily::Name(name.into()), vec![name.into()]);
    }
    if let Some(bytes) = semibold {
        let name = "Segoe UI Semibold";
        f.font_data
            .insert(name.into(), FontData::from_owned(bytes).into());
        f.families
            .insert(FontFamily::Name(name.into()), vec![name.into()]);
    }
    // Hosts without the optional font still use the regular platform face.
    f.families
        .entry(FontFamily::Name("Segoe UI Semibold".into()))
        .or_insert_with(|| vec!["Segoe UI".into()]);
    if let Some(symbols) = symbols {
        let name = "Segoe UI Symbol";
        f.font_data
            .insert(name.into(), FontData::from_owned(symbols).into());
        for family in f.families.values_mut() {
            family.push(name.into());
        }
    }
    ctx.set_fonts(f);
}

pub struct CommandProbe {
    #[cfg(feature = "client")]
    pub client: Option<client::Shared>,
    #[cfg(feature = "inspector-reopen")]
    pub reopen: Option<std::rc::Rc<std::cell::RefCell<reopen::Flow>>>,
    #[cfg(feature = "inspector-save")]
    pub save: std::rc::Rc<std::cell::RefCell<save::SaveFlow>>,
    #[cfg(feature = "inspector-project")]
    operation: Option<operation::Operation>,
    #[cfg(feature = "inspector-scene")]
    canvas: Option<canvas::Canvas>,
    editor: FacingEditor,
    fixture: Vec<u8>,
    touch: bool,
    focus: Option<usize>,
    outcome: Option<Result<Vec<u8>, String>>,
}

impl CommandProbe {
    pub fn new(touch: bool, fixture: Vec<u8>) -> Self {
        Self {
            #[cfg(feature = "inspector-save")]
            save: Default::default(),
            #[cfg(feature = "client")]
            client: None,
            #[cfg(feature = "inspector-reopen")]
            reopen: None,
            #[cfg(feature = "inspector-scene")]
            canvas: None,
            #[cfg(feature = "inspector-project")]
            operation: None,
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

    #[cfg(feature = "inspector-scene")]
    pub fn attach(
        &mut self,
        ctx: &egui::Context,
        state: egui_wgpu::RenderState,
        view: &[u8],
    ) -> Result<(), String> {
        self.canvas = Some(canvas::Canvas::new(ctx, state, view)?);
        Ok(())
    }

    #[cfg(feature = "inspector-project")]
    pub fn set_project(&mut self, data: &[u8]) -> Result<(), String> {
        self.operation = Some(operation::Operation::new(data)?);
        Ok(())
    }

    #[cfg(feature = "inspector-project")]
    pub fn added(&self) -> Option<&operation::ResultState> {
        self.operation.as_ref().map(|o| &o.result)
    }

    fn calculate(&mut self) -> Result<Vec<u8>, String> {
        #[cfg(feature = "inspector-project")]
        if let Some(op) = self.operation.as_mut() {
            let canvas = self.canvas.as_mut().ok_or("missing viewport")?;
            return op.calculate(&self.editor, |preview| {
                let bytes = face::transfer(preview)?;
                canvas.reframe(self.editor.diameter().number())?;
                canvas.set(preview)?;
                Ok(bytes)
            });
        }
        let preview = face::resolve(&self.fixture, Some(&self.editor))?;
        #[cfg(feature = "inspector-scene")]
        if let Some(canvas) = self.canvas.as_mut() {
            canvas.reframe(self.editor.diameter().number())?;
            canvas.set(&preview)?;
        }
        face::transfer(&preview)
    }

    #[cfg(feature = "inspector-time")]
    pub fn status(&self) -> (String, String, Option<f64>) {
        if let Some(Err(reason)) = &self.outcome {
            return (reason.clone(), String::new(), None);
        }
        self.operation
            .as_ref()
            .map(operation::Operation::bar)
            .unwrap_or_default()
    }

    #[cfg(feature = "inspector-reopen")]
    pub fn start_reopen(&mut self) {
        let operation = self.operation.take().expect("fresh qualified input");
        self.reopen = Some(std::rc::Rc::new(std::cell::RefCell::new(
            reopen::Flow::new(operation, self.touch),
        )));
    }

    #[cfg(feature = "client")]
    pub fn start_client(
        &mut self,
        language: oficina_ui::localization::Language,
    ) -> Result<client::Shared, String> {
        let source = self.operation.take().ok_or("missing example")?.source;
        let canvas = self.canvas.take().ok_or("missing viewport")?;
        let app = client::App::new(source, canvas, self.save.clone(), self.touch, language)?;
        let shared = std::rc::Rc::new(std::cell::RefCell::new(app));
        self.client = Some(shared.clone());
        Ok(shared)
    }

    pub fn ui(&mut self, ui: &mut egui::Ui) {
        #[cfg(feature = "client")]
        if let Some(app) = &self.client {
            let request = app.borrow_mut().show(ui);
            #[cfg(target_arch = "wasm32")]
            if request && super::open_project().is_err() {
                app.borrow_mut().cancel_open();
            }
            #[cfg(not(target_arch = "wasm32"))]
            let _ = request;
            return;
        }
        #[cfg(feature = "inspector-reopen")]
        if let Some(flow) = &self.reopen {
            let request = flow
                .borrow_mut()
                .show(ui, self.canvas.as_mut().expect("attached canvas"));
            #[cfg(target_arch = "wasm32")]
            if request && super::open_project().is_err() {
                flow.borrow_mut().cancel();
            }
            #[cfg(not(target_arch = "wasm32"))]
            let _ = request;
            return;
        }
        self.content(ui);
        #[cfg(feature = "inspector-time")]
        if self.operation.is_some() {
            let (message, total, _) = self.status();
            if !message.is_empty() {
                oficina_ui::operation_status::show(ui, self.touch, &message, &total)
            }
        }
    }

    fn content(&mut self, ui: &mut egui::Ui) {
        #[cfg(feature = "inspector-project")]
        if let Some(op) = self.operation.as_ref() {
            use oficina_ui::workspace::{self, Stage};
            let stage = if op.closed() {
                Stage::Closed
            } else if matches!(self.outcome, Some(Ok(_))) {
                Stage::Calculated
            } else if op.can_add() {
                Stage::Editing
            } else {
                Stage::Initial
            };
            workspace::draw(ui, self.touch, &op.identity, stage);
            #[cfg(feature = "inspector-save")]
            if !self.touch
                && (!op.closed()
                    || (op.confirmed.is_none() && self.save.borrow().phase() == "hidden"))
            {
                oficina_ui::project_save::fileless_status(ui, false, self.save.borrow().notice());
            }
        }
        #[cfg(feature = "inspector-project")]
        if self
            .operation
            .as_ref()
            .is_some_and(operation::Operation::closed)
        {
            if let Some(c) = self.canvas.as_mut() {
                #[cfg(feature = "inspector-save")]
                {
                    let mut save = self.save.borrow_mut();
                    if self.touch {
                        if let Some(path) = self
                            .operation
                            .as_ref()
                            .and_then(|o| o.result.drawing.as_ref())
                        {
                            let left = if save.panel_open() {
                                oficina_ui::project_save::panel_width(
                                    ui.ctx().content_rect().width(),
                                )
                            } else {
                                0.
                            };
                            if let Err(err) = c.project_panel(
                                ui.ctx(),
                                left,
                                self.editor.diameter().number(),
                                path,
                            ) {
                                self.outcome = Some(Err(err));
                                return;
                            }
                        }
                    }
                    save.view = c.bounds();
                }
                c.show(ui);
                if let Some(op) = &mut self.operation {
                    op.show_dimensions(ui, self.touch, c.bounds());
                }
            }
            #[cfg(feature = "inspector-save")]
            {
                let confirmed = self.operation.as_mut().and_then(|op| op.confirmed.take());
                self.save.borrow_mut().ui(ui, self.touch, confirmed);
            }
            return;
        }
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
            #[cfg(feature = "inspector-project")]
            if let Some(op) = self.operation.as_mut() {
                op.invalidate(&self.editor)
            }
            #[cfg(feature = "inspector-scene")]
            if let Some(canvas) = self.canvas.as_mut() {
                canvas.clear();
            }
        }
        #[cfg(feature = "inspector-scene")]
        if response.changed[0] {
            if let Some(canvas) = self.canvas.as_mut() {
                if let Err(msg) = canvas.reframe(self.editor.diameter().number()) {
                    self.outcome = Some(Err(msg));
                    return;
                }
            }
        }
        // Observed CTA in the measured before/after states only.
        let y = if matches!(self.outcome, Some(Ok(_))) {
            match screen.width() as u32 {
                1440 => 683.21875,
                1024 => 608.90625,
                _ => 780.015625,
            }
        } else {
            y
        };
        #[cfg(feature = "inspector-project")]
        let y = if self.operation.as_ref().is_some_and(|o| !o.can_add()) {
            // The pending-draft notice has not been inserted yet (03-tool).
            y + 34.
        } else {
            y
        };
        let rect = Rect::from_min_size(
            pos2(x + footer, y),
            vec2((panel - 2. * footer - 7.) / 2., bh),
        );
        ui.painter()
            .rect_filled(rect.expand(3.), 0., egui::Color32::from_rgb(44, 52, 64));
        let button = generate_button(ui, rect, "Calcular percurso →");
        if button.clicked() {
            button.surrender_focus();
            self.outcome = Some(self.calculate());
        }
        #[cfg(feature = "inspector-project")]
        if let (Some(op), Some(canvas)) = (&mut self.operation, &mut self.canvas) {
            let at = rect.translate(vec2(rect.width() + 6., 0.));
            let add = if op.can_add() {
                oficina_ui::add_operation::add_button(ui, at, "+ Adicionar operação")
            } else {
                ui.painter()
                    .rect_filled(at.expand(3.), 0., egui::Color32::from_rgb(44, 52, 64));
                ui.add_enabled_ui(false, |ui| {
                    ui.set_opacity(0.35);
                    oficina_ui::add_operation::add_button(ui, at, "+ Adicionar operação")
                })
                .inner
            };
            if add.clicked() {
                match op.add(&self.editor, canvas, ui.ctx(), screen.width()) {
                    Ok(()) if op.closed() => {
                        add.surrender_focus();
                        self.outcome = None;
                    }
                    Ok(()) => add.request_focus(),
                    Err(reason) => self.outcome = Some(Err(reason)),
                }
                ui.ctx().request_repaint();
            }
        }
        #[cfg(feature = "inspector-scene")]
        if let Some(canvas) = &mut self.canvas {
            canvas.show(ui);
            #[cfg(feature = "inspector-project")]
            if let Some(op) = &mut self.operation {
                op.show_dimensions(ui, self.touch, canvas.bounds());
            }
        }
    }

    #[cfg(feature = "inspector-project")]
    pub fn draft_state(&self) -> [u32; 3] {
        let Some(op) = &self.operation else {
            return [0; 3];
        };
        let changes = op.changes();
        [
            changes.revision.try_into().expect("short probe"),
            changes.dirty.into(),
            op.can_add().into(),
        ]
    }

    /// Read the egui result for the same evidence on both hosts.
    #[cfg(feature = "inspector-project")]
    pub fn measures(&self) -> [f32; 12] {
        let Some(op) = &self.operation else {
            return [0.; 12];
        };
        let d = op.display;
        let coords =
            |r: Option<Rect>| r.map_or([0.; 4], |r| [r.left(), r.top(), r.width(), r.height()]);
        let [x, y, w, h] = coords(d.group);
        let [a, b, c, e] = coords(d.button);
        [
            x,
            y,
            w,
            h,
            a,
            b,
            c,
            e,
            d.button_focus as u8 as f32,
            d.group_focus as u8 as f32,
            d.expanded.map_or(-1., |value| value as u8 as f32),
            d.keyboard_ring as u8 as f32,
        ]
    }

    pub fn guides(&self) -> Vec<u8> {
        #[cfg(feature = "inspector-scene")]
        if let Some(c) = &self.canvas {
            return c.trace();
        }
        Vec::new()
    }

    pub fn output(&self) -> &[u8] {
        match &self.outcome {
            Some(Ok(data)) => data,
            _ => &[],
        }
    }

    pub fn state(&self) -> String {
        #[cfg(feature = "inspector-project")]
        if let Some(record) = self.added().filter(|r| !r.state.is_empty()) {
            return format!("added|{}", record.state);
        }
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
