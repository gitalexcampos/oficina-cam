//! Persistent classic navigation for the live XYZ draft. The header and
//! tree observe the same project display unit as the paused timeline.
use super::{Player, Probe};
use egui::{vec2, Align2, Color32, FontId, Rect, Ui};
use oficina_ui::tablet_tree::Contents;

impl Probe {
    pub(super) fn workspace(
        &mut self,
        ui: &mut Ui,
        tree: Rect,
        view: Rect,
        side: Rect,
        player: &mut Player,
    ) {
        let info = player.inspection.as_ref().unwrap();
        let unit = info.panel.unit;
        let l = info.panel.lighting.language;
        if let Some(next) = self.project_column(ui, tree, view, Some(side), unit, l) {
            player.inspection.as_mut().unwrap().panel.unit = next;
            player.describe();
            self.draft.as_mut().unwrap().project.mark();
            ui.ctx().request_repaint();
        }
    }

    pub(super) fn project_column(
        &mut self,
        ui: &mut Ui,
        tree: Rect,
        view: Rect,
        side: Option<Rect>,
        unit: oficina_parity::editor::detail_readout::display_unit::DisplayUnit,
        l: oficina_ui::localization::Language,
    ) -> Option<oficina_parity::editor::detail_readout::display_unit::DisplayUnit> {
        let label = unit.suffix();
        let model = l.text("Superfície de exemplo");
        let tool = format!("{} · T2", l.text("Rascunho"));
        let data = Contents {
            project: l.text("Projeto CAM"),
            unit: label,
            configuration: l.text("Configuração 1"),
            offset: "G54",
            post: "Mach3",
            model,
            operations: 0,
            draft: Some((l.text("Paralelo 3D"), &tool)),
            file_status: l.text(
                "Projeto sem arquivo. Use Salvar projeto quando quiser guardar este trabalho.",
            ),
        };
        let p = ui.painter();
        let rgb = Color32::from_rgb;
        let ink = rgb(225, 229, 234);
        p.rect_filled(tree, 0., rgb(48, 54, 64));
        let bar = Rect::from_min_max(tree.right_top(), view.right_top());
        p.rect_filled(bar, 0., rgb(40, 45, 52));
        p.circle_filled(bar.left_center() + vec2(18., 0.), 3., rgb(133, 209, 253));
        p.text(
            bar.left_center() + vec2(30., 0.),
            Align2::LEFT_CENTER,
            format!("{} / {}", model, l.text("Vista 3D")),
            FontId::proportional(11.),
            ink,
        );
        p.text(
            bar.right_center() - vec2(15., 0.),
            Align2::RIGHT_CENTER,
            format!("XYZ    •    {}    •    {}", data.post, label.to_uppercase()),
            FontId::proportional(10.),
            rgb(187, 205, 217),
        );
        if let Some(side) = side {
            let title = Rect::from_min_size(side.min, vec2(side.width(), 43.));
            p.rect_filled(title, 0., rgb(68, 80, 98));
            p.text(
                title.left_center() + vec2(13., 0.),
                Align2::LEFT_CENTER,
                l.text("Simulação de usinagem"),
                FontId::proportional(13.),
                ink,
            );
        }
        self.tree.show_classic(ui, tree, &data, unit, l)
    }

    pub fn classic_tree_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let mut row = self.classic_metrics(slot);
        if row.is_empty() {
            return row;
        }
        let (focus, ring) = self.tree.focus();
        let (unit, outline) = self.tree.unit_focus();
        row.extend(self.tree.disclosures().map(f64::from));
        row.push(if unit {
            5.
        } else {
            focus.map_or(0., |section| (section as usize + 1) as f64)
        });
        row.push(f64::from(ring || outline));
        row.extend(self.tree.scroll().map(f64::from));
        for r in self.tree.bounds() {
            row.extend(r.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }));
        }
        assert_eq!(row.len(), 199);
        row
    }
}
