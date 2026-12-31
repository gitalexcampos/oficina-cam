//! Embedded example only. Two existing controls during the confirmed
//! initial dwell or first plunge. No simulated menu commands.
#[path = "../fixture/ball_prefix.rs"]
mod ball_prefix;
mod controls;
#[path = "../detail_support/overlays.rs"]
#[allow(dead_code)]
mod overlays;
mod preview;
#[path = "../shared/rotation.rs"]
mod rotation;
use egui::{pos2, Color32, Context, FontData, FontDefinitions, FontFamily, Ui};
use oficina_parity::{
    cam::{
        region_grid::{Band, Stage},
        whole_grid::Quality,
    },
    editor::{
        assembly_region::{update, Labels, Simulation},
        region_inspector::RegionInspector,
    },
};
use oficina_ui::region_fields::{Choice, RegionFields};
use oficina_ui::render::{annotations, detail::DetailView, sim_tool};

pub fn fonts(ctx: &Context, regular: Vec<u8>, tool: Vec<u8>, bold: Vec<u8>, semibold: Vec<u8>) {
    let mut defs = FontDefinitions::default();
    let name = "Segoe UI";
    defs.font_data
        .insert(name.into(), FontData::from_owned(regular).into());
    for family in [FontFamily::Name(name.into()), FontFamily::Proportional] {
        defs.families.insert(family, vec![name.into()]);
    }
    for (face, bytes) in [
        (sim_tool::FACE, tool),
        (annotations::FACE, bold),
        ("Segoe UI Semibold", semibold),
    ] {
        if !bytes.is_empty() {
            defs.font_data
                .insert(face.into(), FontData::from_owned(bytes).into());
            defs.families
                .insert(FontFamily::Name(face.into()), vec![face.into()]);
        }
    }
    ctx.set_fonts(defs);
}

pub struct Inspector {
    model: RegionInspector,
    ui: RegionFields,
    tablet: bool,
    width: f32,
    origin: egui::Pos2,
    preview: Option<preview::Preview>,
    pub metrics: Vec<f64>,
    pub text: String,
}
impl Inspector {
    pub fn new(input: &[f64], renderer: &egui_wgpu::RenderState) -> Self {
        let (values, extra_view) = input.split_at(input.len().min(52));
        let [w, d, h, diameter, step, resolution, duration, dwell_end, width, top, touch, ref extra @ ..] =
            *values
        else {
            panic!("fixture length")
        };
        assert_eq!([w, d, diameter], [72., 72., 4.]);
        assert!(step == 0. || step == 1.);
        let stage = Stage {
            section_width: diameter,
            parallel_step: (step > 0.).then_some(step),
            band: Band::None,
        };
        let model = match extra {
            [] => RegionInspector::new([w, d, h], stage, resolution, duration, dwell_end, 1),
            [step, prefix @ ..] => {
                assert_eq!(*step, 18.);
                let data = ball_prefix::decode(prefix);
                assert_eq!(data.dwell, dwell_end);
                RegionInspector::at_plunge(
                    [w, d, h],
                    stage,
                    resolution,
                    duration,
                    *step / 1000. * duration,
                    dwell_end,
                    data.spans,
                    data.shank,
                    data.margin,
                )
            }
        }
        .expect("checked assembly/stock fixture");
        let mut origin = pos2(8., top as f32);
        let preview = if extra_view.is_empty() {
            None
        } else {
            let [vw, vh, yaw, pitch, roll, upper, left, top, ref mount @ ..] = *extra_view else {
                panic!("invalid camera data")
            };
            origin = pos2(left as f32, top as f32);
            Some(preview::Preview::new(
                renderer.clone(),
                [vw, vh],
                [w, d, h],
                [yaw, pitch, roll],
                mount.try_into().unwrap(),
                upper,
            ))
        };
        Self {
            origin,
            preview,
            model,
            ui: RegionFields::default(),
            tablet: touch == 1.,
            width: width as f32,
            metrics: Vec::new(),
            text: String::new(),
        }
    }
    pub fn controls(&self) -> &[f64] {
        self.preview.as_ref().map_or(&[], |v| v.controls())
    }
    pub fn pointer_snapshot(&self) -> Vec<f64> {
        let mut state = self.metrics[24..33].to_vec();
        state.push(f64::from(self.ui.is_open()));
        state
    }
    pub fn heights(&self) -> &[f64] {
        self.model.stock().material().heights()
    }
    pub fn draw(&mut self, ui: &mut Ui) {
        let rect = ui.ctx().content_rect();
        ui.painter()
            .rect_filled(rect, 0., Color32::from_rgb(39, 50, 62));
        let sim = self
            .model
            .region()
            .map_or(Simulation::Whole, Simulation::Detail);
        let update=update(true,sim,&[("i1","Superfície de exemplo")],
            Labels{title:"Detalhe por região",entire:"Bloco inteiro",
            hint:"Recorte da peça em qualidade de acabamento. O volume é local e o tempo é do programa inteiro."}).unwrap();
        let selector = update.selector.unwrap();
        let origin = self.origin;
        let response = self.ui.show(
            ui,
            origin,
            self.width,
            self.tablet,
            &selector,
            self.model.quality(),
        );
        if let Some(view) = &mut self.preview {
            view.show(ui, &self.model, self.tablet);
        }
        if let Some(action) = response.action {
            let changed = match action {
                Choice::Region(id) => self.model.select_region(&id),
                Choice::Quality(q) => self.model.select_quality(q),
            };
            changed.expect("only closed fixture input is allowed");
            ui.ctx().request_repaint();
            return;
        }
        let v = &mut self.metrics;
        v.clear();
        for b in response.boxes {
            v.extend(b.map_or([-1.; 4], |r| {
                [
                    r.left() - origin.x,
                    r.top() - origin.y,
                    r.width(),
                    r.height(),
                ]
                .map(f64::from)
            }));
        }
        let stock = self.model.stock();
        let grid = stock.grid();
        let q = match self.model.quality() {
            Quality::Standard => 0.,
            Quality::Detail => 1.,
            Quality::Finish => 2.,
        };
        v.extend([
            response.focus as f64,
            f64::from(response.ring),
            q,
            f64::from(update.quality_hidden),
            self.model.time(),
            stock.material().revision() as f64,
            stock.material().removed(),
            grid.cells[0] as f64,
            grid.cells[1] as f64,
            grid.pitch[0],
            grid.pitch[1],
            grid.requested_spacing,
            grid.effective_spacing,
            f64::from(grid.sampling_limited),
        ]);
        if let Some(position) = self.model.position() {
            v.extend(position);
            v.push(self.model.index().expect("plunge index") as f64);
        }
        if let Some(view) = &self.preview {
            v.extend(view.metrics());
        }
        self.text = [
            selector.title,
            selector.options[0].1.as_str(),
            selector.options[1].1.as_str(),
            selector.selected,
            if selector.hint_hidden {
                ""
            } else {
                selector.hint
            },
        ]
        .join("\t");
    }
}
