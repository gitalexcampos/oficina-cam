//! P49 / V-XY. Keep selection, preclear and the facet calculation in the
//! shared client. This exercise grants no machining or simulation authority.
mod geometry;
mod plan;
#[cfg(target_arch = "wasm32")]
pub(crate) mod pointer;
mod view;

use egui::{pos2, vec2, Key, Modifiers, Pos2, Rect, Sense, Ui};
use geometry::{contains, Corner, Facet, Region, Surface};
use oficina_parity::editor::tablet_dock::{Drawer, Request};
use oficina_project_probe::Example;
use oficina_ui::{localization::Language, operation_status};
use view::{button, text};

pub struct Xy {
    model: Option<Surface>,
    area: bool,
    drawer: Drawer,
    picking: bool,
    cavity: bool,
    top: bool,
    first: Option<Corner>,
    region: Option<Region>,
    repeated: bool,
    slopes: [String; 2],
    preclear: bool,
    facets: Vec<Facet>,
    result: Option<plan::ResultXY>,
    failure: Option<&'static str>,
    focus: &'static str,
    targets: [Pos2; 10],
}

impl Default for Xy {
    fn default() -> Self {
        Self {
            model: None,
            area: false,
            drawer: Drawer::Inspector,
            picking: false,
            cavity: false,
            top: false,
            first: None,
            region: None,
            repeated: false,
            slopes: ["45".into(), "90".into()],
            preclear: false,
            facets: Vec::new(),
            result: None,
            failure: None,
            focus: "-",
            targets: [Pos2::ZERO; 10],
        }
    }
}

impl Xy {
    pub fn targets(&self) -> Vec<f32> {
        self.targets.iter().flat_map(|p| [p.x, p.y]).collect()
    }

    pub fn paths(&self) -> Vec<f64> {
        let mut output = Vec::new();
        if let Some(result) = &self.result {
            for path in &result.paths {
                output.push(path.len() as f64);
                output.extend(path.iter().flatten());
            }
        }
        output
    }

    fn counts(&self) -> (usize, usize, usize) {
        self.result.as_ref().map_or((0, 0, 0), |r| {
            (
                r.paths.len(),
                r.paths.iter().map(Vec::len).sum(),
                r.rejected,
            )
        })
    }

    pub fn state(&self) -> String {
        let phase = if !self.area {
            "entry"
        } else if self.cavity {
            "cavity"
        } else if self.first.is_some() {
            "first"
        } else if self.picking {
            "pick"
        } else if self.result.is_some() {
            "calculated"
        } else if self.preclear {
            "checked"
        } else if self.region.is_some() {
            "region"
        } else {
            "area"
        };
        let fmt =
            |point: Option<Corner>| point.map_or_else(|| "-|-".into(), |[x, y]| format!("{x}|{y}"));
        let first = fmt(self.first.or_else(|| self.region.map(|r| r[0])));
        let last = fmt(self.region.map(|r| r[1]));
        let [min, max] = &self.slopes;
        let (passes, points, rejected) = self.counts();
        format!(
            "{phase}|{}|{first}|{last}|{min}|{max}|{}|{}|{}|{}|{passes}|{points}|{rejected}",
            self.focus,
            self.preclear,
            self.facets.len(),
            self.warning().0,
            self.cavity
        )
    }

    fn slopes(&self) -> Option<Corner> {
        let [a, b] = self
            .slopes
            .each_ref()
            .map(|s| s.trim().replace(',', ".").parse::<f64>().ok());
        let (lo, hi) = (a?, b?);
        (lo >= 1. && hi <= 90. && lo <= hi).then_some([lo, hi])
    }

    fn warning(&self) -> (&'static str, &'static str, &'static str) {
        if let Some(reason) = self.failure {
            ("failed", reason, "z-pick-region")
        } else if self.repeated {
            (
                "opposite",
                "Selecione dois cantos opostos da região XY.",
                "view",
            )
        } else if self.region.is_none() || self.cavity {
            ("region", "Escolher região", "pick-cavity")
        } else if self.slopes().is_none() {
            ("slope", "Rever inclinação", "zSlopeMin")
        } else if self.facets.is_empty() {
            ("empty", "Sem superfície na faixa", "zSlopeMin")
        } else if !self.preclear {
            ("preclear", "Confirmar desbaste", "zPrecleared")
        } else {
            ("-", "", "")
        }
    }

    fn update(&mut self) {
        self.result = None;
        self.failure = None;
        self.facets = match (self.model.as_ref(), self.region, self.slopes()) {
            (Some(model), Some(bounds), Some(angles)) => model.facets(bounds, angles),
            _ => Vec::new(),
        };
    }

    fn picker(&mut self, enabled: bool, cavity: bool) {
        self.picking = enabled;
        self.cavity = enabled && cavity;
        self.first = None;
        self.repeated = false;
        self.top |= enabled;
        let request = if enabled {
            Request::BeginSelection
        } else {
            Request::EndSelection
        };
        self.drawer = self.drawer.transition(request, true);
    }

    fn corner(&mut self, p: Corner) {
        let Some(a) = self.first else {
            self.first = Some(p);
            return;
        };
        if (0..2).any(|i| (p[i] - a[i]).abs() < 0.001) {
            self.repeated = true;
            return;
        }
        let next = [a, p];
        // preclear-region.js. No optimized links, unchanged mesh, stock and tool.
        self.preclear &= self.region.is_some_and(|old| contains(old, next));
        self.region = Some(next);
        self.picker(false, false);
        self.update();
    }

    fn hint(&self, lang: Language, touch: bool) -> String {
        if self.cavity {
            return lang.text("Limitar por cavidade").into();
        }
        if self.picking {
            return lang
                .text(match (touch, self.first.is_some()) {
                    (true, false) => "Toque no primeiro canto.",
                    (true, true) => "Toque no canto oposto.",
                    (false, false) => "Clique no primeiro canto da região na vista superior.",
                    (false, true) => "Clique no canto oposto.",
                })
                .into();
        }
        if self.facets.is_empty() {
            return lang
                .text("Escolha uma cavidade, faces STEP ou uma região XY.")
                .into();
        }
        format!(
            "{} · {}",
            lang.text("Facetas no intervalo de inclinação"),
            self.facets.len()
        )
    }

    pub fn show(&mut self, ui: &mut Ui, touch: bool, lang: Language, source: &Example) -> bool {
        if self.model.is_none() {
            self.model = Surface::read(source);
        }
        let Some(model) = self.model.as_ref() else {
            operation_status::show(ui, touch, lang.text("Rever seleção"), "");
            return true;
        };
        let screen = ui.ctx().content_rect();
        let columns = self
            .drawer
            .columns(screen.width() as u32, screen.height() as u32);
        let hidden = touch && self.drawer == Drawer::Folded;
        let width = if touch {
            columns.inspector as f32
        } else {
            360.
        };
        let left = screen.right() - width;
        let view = if touch {
            Rect::from_min_max(
                pos2(0., 100.),
                pos2(
                    columns.viewport[1] as f32,
                    screen.bottom() - if hidden { 114. } else { 30. },
                ),
            )
        } else {
            Rect::from_min_max(pos2(260., 188.296875), pos2(left, screen.bottom() - 29.))
        };
        let Some(frame) = model.frame([view.width() as f64, view.height() as f64], self.top) else {
            return false;
        };
        view::surface(ui, view, &frame, model, &self.facets, self.top);
        let r = ui.interact(view, ui.make_persistent_id("view"), Sense::click());
        for (i, fraction) in [0.25, 0.75].into_iter().enumerate() {
            let at = [model.size[0] * fraction, model.size[1] * fraction];
            self.targets[2 + i] = view::witness(&frame, view, at);
        }
        let corner = |p: Pos2| {
            let local = p - view.min;
            model.pick(&frame, [f64::from(local.x), f64::from(local.y)])
        };
        let guide = self
            .first
            .and_then(|a| r.hover_pos().and_then(corner).map(|b| [a, b]));
        if let Some(result) = &self.result {
            view::paths(ui, view, &frame, &result.paths);
        }
        view::overlay(ui, view, &frame, guide.or(self.region), self.first);
        let escape = ui.input_mut(|i| i.consume_key(Modifiers::NONE, Key::Escape));
        // Use the drawer from the start of this frame. A releasing touch can
        // never also activate a button that returns over the same coordinates.
        if escape && self.picking {
            self.picker(false, false);
            r.request_focus();
            ui.ctx().request_repaint();
            return false;
        }
        if r.clicked() {
            r.request_focus();
            if self.picking && !self.cavity {
                let position = r.interact_pointer_pos();
                #[cfg(target_arch = "wasm32")]
                let position = position.map(|p| pointer::released(ui.ctx(), p));
                if let Some(point) = position.filter(|p| view.contains(*p)).and_then(corner) {
                    self.corner(point);
                    ui.ctx().request_repaint();
                }
            }
        }
        if hidden {
            let bar = Rect::from_min_max(
                pos2(0., view.bottom()),
                pos2(screen.right(), screen.bottom() - 30.),
            );
            let cancel =
                Rect::from_center_size(bar.right_center() - vec2(80., 0.), vec2(138., 44.));
            self.targets[7] = cancel.center();
            let area = Rect::from_min_max(bar.min, pos2(cancel.left() - 8., bar.bottom()));
            text(ui, area, &self.hint(lang, true), true);
            if button(ui, cancel, "xy-cancel", lang.text("Cancelar"), false).clicked() {
                self.picker(false, false);
                r.request_focus();
                ui.ctx().request_repaint();
            }
        } else if self.panel(ui, touch, lang, left, view.top(), view.bottom()) {
            return true;
        }
        let warning = self.warning();
        let status = if self.result.is_some() && warning.0 == "-" {
            let (passes, points, _) = self.counts();
            lang.calculated_status(passes as u32, points as u32)
        } else if warning.0 != "-" {
            let mut label = lang.text(warning.1).to_owned();
            if !self.preclear && warning.0 != "preclear" && !self.repeated && self.failure.is_none()
            {
                label.push_str(" · ");
                label.push_str(lang.text("Confirmar desbaste"));
            }
            label
        } else {
            String::new()
        };
        operation_status::show(ui, touch, &status, "");
        self.focus = [
            "view",
            "tab-area",
            "z-pick-region",
            "zSlopeMin",
            "zSlopeMax",
            "zPrecleared",
            "pick-cavity",
        ]
        .into_iter()
        .find(|id| ui.memory(|m| m.has_focus(ui.make_persistent_id(*id))))
        .unwrap_or("-");
        false
    }

    fn panel(
        &mut self,
        ui: &mut Ui,
        touch: bool,
        l: Language,
        left: f32,
        top: f32,
        bottom: f32,
    ) -> bool {
        let right = ui.ctx().content_rect().right();
        let full = Rect::from_min_max(pos2(left, top), pos2(right, bottom));
        ui.painter().rect_filled(full, 0., view::PANEL);
        let x = left + if touch { 13. } else { 16. };
        let w = right - x - if touch { 12. } else { 15. };
        let line = |y, h| Rect::from_min_size(pos2(x, y), vec2(w, h));
        let close = Rect::from_min_size(pos2(right - 91., top), vec2(86., 44.));
        let title = Rect::from_min_max(pos2(x, top), close.left_bottom());
        self.targets[8] = close.center();
        text(ui, title, l.text("Contorno 3D em Z"), false);
        if button(ui, close, "xy-close", l.text("Fechar"), false).clicked() {
            return true;
        }
        let tab = line(top + 44., 44.);
        self.targets[0] = tab.center();
        if button(ui, tab, "tab-area", l.text("Geometria"), self.area).clicked() {
            self.area = true;
            ui.ctx().request_repaint();
        }
        if !self.area {
            text(
                ui,
                line(tab.bottom() + 12., 48.),
                l.text("Escolha uma cavidade, faces STEP ou uma região XY."),
                false,
            );
            return false;
        }
        let y = if touch { 295.1875 } else { top + 152.578125 };
        let cavity = line(y, 44.);
        let clear = line(y + 48., 44.);
        let delimit = line(y + 98., 44.);
        self.targets[9] = cavity.center();
        self.targets[1] = delimit.center();
        self.targets[7] = delimit.center();
        if button(
            ui,
            cavity,
            "pick-cavity",
            l.text("Limitar por cavidade"),
            self.cavity,
        )
        .clicked()
        {
            self.picker(!self.cavity, true);
            self.preclear = false;
            self.result = None;
            self.failure = None;
            ui.ctx().request_repaint();
            return false;
        }
        if self.region.is_some()
            && button(
                ui,
                clear,
                "area-clear",
                l.text("Limpar todas as seleções"),
                false,
            )
            .clicked()
        {
            self.region = None;
            self.preclear = false;
            self.picker(false, false);
            self.update();
            ui.ctx().request_repaint();
        }
        let pick = self.picking && !self.cavity;
        if button(
            ui,
            delimit,
            "z-pick-region",
            l.text("Delimitar região XY"),
            pick,
        )
        .clicked()
        {
            self.picker(!pick, false);
            ui.ctx().request_repaint();
            return false;
        }
        let prior = self.slopes();
        let edit = [line(y + 166., 44.), line(y + 238., 44.)];
        self.targets[4] = edit[0].center();
        let a = view::slope(
            ui,
            edit[0],
            "zSlopeMin",
            l.text("Inclinação mínima · °"),
            &mut self.slopes[0],
        );
        let b = view::slope(
            ui,
            edit[1],
            "zSlopeMax",
            l.text("Inclinação máxima · °"),
            &mut self.slopes[1],
        );
        if a || b {
            self.preclear &= prior
                .zip(self.slopes())
                .is_some_and(|([u, v], [a, b])| a >= u && b <= v);
            self.update();
            ui.ctx().request_repaint();
        }
        text(
            ui,
            line(tab.bottom() + 5., y - tab.bottom() - 10.),
            &self.hint(l, touch),
            self.result.is_some(),
        );
        let confirm = line(y + 290., 46.);
        let action = line((bottom - 62.).max(confirm.bottom() + 6.), 44.);
        self.targets[5] = confirm.center();
        self.targets[6] = action.center();
        let label = format!(
            "{}  {}",
            if self.preclear { "☑" } else { "☐" },
            l.text("Região já desbastada para acabamento")
        );
        if button(ui, confirm, "zPrecleared", &label, self.preclear).clicked() {
            self.preclear = !self.preclear;
            self.result = None;
            self.failure = None;
            ui.ctx().request_repaint();
        }
        let generate = button(
            ui,
            action,
            "generate",
            &format!("{} →", l.text("Calcular percurso")),
            true,
        );
        if generate.clicked() {
            let (reason, _, control) = self.warning();
            if reason == "-" && !self.picking {
                self.update();
                if let (Some(model), Some(region)) = (self.model.as_ref(), self.region) {
                    match plan::calculate(model, region, &self.facets, self.preclear) {
                        Ok(result) => self.result = Some(result),
                        Err(reason) => self.failure = Some(reason),
                    }
                }
                generate.surrender_focus();
            } else if !control.is_empty() {
                let id = ui.make_persistent_id(control);
                ui.memory_mut(|m| m.request_focus(id));
            }
            ui.ctx().request_repaint();
        }
        false
    }
}

#[cfg(all(test, target_os = "windows"))]
mod tests {
    use super::*;

    fn sample() -> Xy {
        let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../../artifacts/131/project-oracle/sample/classic-before.ofcam");
        let input = Example::from_before(&std::fs::read(path).unwrap()).unwrap();
        Xy {
            area: true,
            model: Some(Surface::read(&input).unwrap()),
            ..Xy::default()
        }
    }

    #[test]
    fn xy_from_the_resized_view_matches_the_original_facet_selection() {
        // operation-ui-benchmark-geometry.cjs, with the original click rounding.
        for (viewport, count) in [
            ([768., 810.], 255),
            ([1024., 554.], 213),
            ([820., 682.703125], 229),
        ] {
            let mut xy = sample();
            let f = xy.model.as_ref().unwrap().frame(viewport, true).unwrap();
            xy.picker(true, false);
            assert_eq!(xy.drawer, Drawer::Folded);
            for target in [18., 54.] {
                let top = if viewport[0] == 820. {
                    188.296875
                } else {
                    100.
                };
                let rect = Rect::from_min_size(
                    pos2(0., top),
                    vec2(viewport[0] as f32, viewport[1] as f32),
                );
                let local = view::witness(&f, rect, [target, target]) - rect.min;
                let picked = xy
                    .model
                    .as_ref()
                    .unwrap()
                    .pick(&f, [f64::from(local.x), f64::from(local.y)])
                    .unwrap();
                assert!(picked.into_iter().all(|v| (v - target).abs() < 0.15));
                xy.corner(picked);
            }
            assert!(!xy.picking && !xy.cavity);
            assert_eq!(xy.drawer, Drawer::Inspector);
            assert_eq!(xy.warning().0, "empty");
            xy.slopes[0] = "20".into();
            xy.update();
            assert_eq!(xy.facets.len(), count);
            assert_eq!(xy.warning().0, "preclear");
            let model = xy.model.as_ref().unwrap();
            let region = xy.region.unwrap();
            assert!(plan::calculate(model, region, &xy.facets, false).is_err());
            xy.preclear = true;
            assert_eq!(xy.warning().0, "-");
            xy.result = Some(plan::calculate(model, region, &xy.facets, true).unwrap());
            assert_eq!(
                xy.counts(),
                match count {
                    255 => (116, 1211, 453),
                    213 => (116, 1199, 466),
                    _ => (116, 1198, 474),
                }
            );
        }
    }

    #[test]
    fn xy_cancellation_preserves_selection_and_enlargement_revokes_preclear() {
        let mut xy = sample();
        xy.picker(true, false);
        xy.corner([18.; 2]);
        xy.corner([18., 54.]);
        assert_eq!(xy.warning().0, "opposite");
        assert!(xy.picking && xy.region.is_none());
        xy.corner([54.; 2]);
        xy.preclear = true;
        let bounds = xy.region;
        xy.picker(true, false);
        xy.corner([1.; 2]);
        xy.picker(false, false);
        assert!(xy.preclear && xy.region == bounds && xy.first.is_none());
        xy.picker(true, false);
        xy.corner([40.; 2]);
        xy.corner([25.; 2]);
        assert!(xy.preclear);
        xy.picker(true, false);
        xy.corner([1.; 2]);
        xy.corner([42.; 2]);
        assert!(!xy.preclear);
    }
}
