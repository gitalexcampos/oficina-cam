//! Authored interface translations shared by the native and WASM UI.
mod client;
mod editor_zero;
mod empty;
mod end;
mod exit;
mod finish;
mod legend;
mod lighting;
mod machine;
mod material;
mod project_reopen;
mod projects;
mod shell;
mod simulation_command;
mod view;
mod workspace;

/// Language order from the frozen interface catalog. The tablet probe selects
/// Portuguese by default. Host preference resolution belongs to the host.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
#[repr(usize)]
pub enum Language {
    #[default]
    Pt = 0,
    En = 1,
    Es = 2,
    De = 3,
    It = 4,
    Fr = 5,
    Ru = 6,
    Tr = 7,
    Pl = 8,
    ZhTw = 9,
}

use oficina_parity::editor::preferences::Language as PreferenceLanguage;

impl From<Language> for PreferenceLanguage {
    fn from(value: Language) -> Self {
        Self::ALL[value as usize]
    }
}

impl From<PreferenceLanguage> for Language {
    fn from(value: PreferenceLanguage) -> Self {
        [
            Self::Pt,
            Self::En,
            Self::Es,
            Self::De,
            Self::It,
            Self::Fr,
            Self::Ru,
            Self::Tr,
            Self::Pl,
            Self::ZhTw,
        ][value as usize]
    }
}

impl Language {
    pub fn selected_operations(self, count: u32, total: Option<u32>) -> String {
        PreferenceLanguage::from(self).selected_operations(count, total)
    }

    /// Individual Parallel 3D result (app.js:831,839). Excludes adaptive notes.
    pub fn calculated_status(self, passes: u32, points: u32) -> String {
        let format = |n: u32| {
            let digits = n.to_string();
            let (separator, minimum) = empty::GROUPS[self as usize];
            if digits.len() < minimum {
                return digits;
            }
            let mut grouped = String::new();
            for (i, c) in digits.chars().enumerate() {
                if i > 0 && (digits.len() - i) % 3 == 0 {
                    grouped.push_str(separator);
                }
                grouped.push(c);
            }
            grouped
        };
        empty::SUCCESS[self as usize]
            .replace("{passes}", &format(passes))
            .replace("{points}", &format(points))
    }

    pub fn machine_text(self, key: &str) -> &'static str {
        let rows = machine::ROWS;
        rows.iter()
            .find(|(id, _)| *id == key)
            .unwrap_or_else(|| rows.last().unwrap())
            .1[self as usize]
    }
    /// Name of a tab whose project was never saved.
    pub fn unnamed_project(self) -> &'static str {
        shell::UNNAMED[self as usize]
    }

    pub fn text(self, source: &'static str) -> &'static str {
        self.translated(source)
    }

    pub fn translated(self, source: &str) -> &str {
        lighting::ROWS
            .iter()
            .chain(material::ROWS)
            .chain(finish::ROWS)
            .chain(view::ROWS)
            .chain(end::ROWS)
            .chain(workspace::ROWS)
            .chain(exit::ROWS)
            .chain(editor_zero::ROWS)
            .chain(simulation_command::ROWS)
            .chain(legend::ROWS)
            .chain(empty::ROWS)
            .chain(project_reopen::ROWS)
            .chain(client::ROWS)
            .chain(projects::ROWS)
            .chain(shell::ROWS)
            .find(|(key, _)| *key == source)
            .map_or_else(
                || PreferenceLanguage::from(self).text(source),
                |(_, translations)| translations[self as usize],
            )
    }

    /// Count at the top of the recalculation dialog (workspace.js).
    pub fn recalculation_count(self, completed: u32, total: u32) -> String {
        self.recalculation_counter(
            completed,
            total,
            &project_reopen::COUNT_ONE,
            &project_reopen::COUNT_MANY,
        )
    }

    /// Completed progress/status label (app.js).
    pub fn recalculation_done_label(self, completed: u32, total: u32) -> String {
        self.recalculation_counter(
            completed,
            total,
            &project_reopen::DONE_LABEL_ONE,
            &project_reopen::DONE_LABEL_MANY,
        )
    }

    fn recalculation_counter(
        self,
        completed: u32,
        total: u32,
        one: &[&str; 10],
        many: &[&str; 10],
    ) -> String {
        let template = if total == 1 { one } else { many };
        template[self as usize]
            .replace("{done}", &completed.to_string())
            .replace("{total}", &total.to_string())
    }

    pub fn recalculation_done_status(self, count: u32) -> String {
        project_reopen::DONE_STATUS[self as usize].replace("{count}", &count.to_string())
    }

    /// Display title for a default Faceamento row. User-authored names are
    /// kept by the caller. The ordinal follows the current sequence.
    pub fn face_reopen_title(self, index: u32) -> String {
        project_reopen::TITLE[self as usize].replace("{index}", &index.to_string())
    }

    /// The diameter is the canonical display number and remains untranslated.
    pub fn face_reopen_detail(self, tool: u32, diameter: &str, passes: Option<u32>) -> String {
        let template = if passes.is_some() {
            &project_reopen::READY_DETAIL
        } else {
            &project_reopen::PENDING_DETAIL
        };
        let text = template[self as usize].replace("{tool}", &tool.to_string());
        let text = match passes {
            Some(count) => text.replace("{passes}", &count.to_string()),
            None => text,
        };
        text.replace("{diameter}", diameter)
    }

    /// Estimate for the saved row, using seconds from the actual result.
    pub fn face_reopen_timing(self, duration: Option<f64>) -> String {
        match duration {
            Some(seconds) => project_reopen::TIMING[self as usize]
                .replace("{duration}", &crate::operation_status::hours(seconds)),
            None => self.text("Estimativa: aguardando recálculo").to_owned(),
        }
    }

    /// Totals for the reopened sequence. The caller omits the view when it has no operations.
    pub fn face_reopen_total(self, duration: Option<f64>, pending: u32) -> String {
        let template = match (duration, pending) {
            (None, 0) => return self.text("Total: aguardando cálculo").to_owned(),
            (None, 1) => &project_reopen::PENDING_TOTAL_ONE,
            (None, _) => &project_reopen::PENDING_TOTAL_MANY,
            (Some(_), 0) => &project_reopen::TOTAL,
            (Some(_), 1) => &project_reopen::SUBTOTAL_ONE,
            (Some(_), _) => &project_reopen::SUBTOTAL_MANY,
        };
        let text = template[self as usize].replace("{pending}", &pending.to_string());
        match duration {
            Some(seconds) => text.replace("{duration}", &crate::operation_status::hours(seconds)),
            None => text,
        }
    }

    /// app.js::chooseZeroOnBlock. Pass the original z_label from the resolved
    /// stock origin, or "confira o painel" when resolution failed.
    pub fn origin_confirmation(self, point: u8, z_label: &str) -> String {
        let Some(name) = oficina_parity::editor::stock_origin::point_name(point) else {
            return String::new();
        };
        let name = self.text(name);
        let z = self.translated(z_label);
        let recalculate = self.text("Recalcule o percurso.");
        format!("XY: {name}. Z: {z}. {recalculate}")
    }

    /// Individual XYZ preview in mm, G54 and Mach3, for the CNC XYZ + A fixture.
    /// `top` is the initial height relative to the work zero.
    pub fn simulation_note(self, top: f64) -> String {
        end::NOTES[self as usize].replace("{top}", &decimal_three(top))
    }

    /// Describe the current visual XYZ grid in millimetres, as in the portable inspector.
    #[cfg(feature = "detail-scene")]
    pub fn detail_description(
        self,
        quality: oficina_parity::cam::whole_grid::Quality,
        cells: [usize; 2],
        pitch: [f64; 2],
        limited: bool,
    ) -> String {
        use oficina_parity::cam::whole_grid::Quality;
        let quality = self.text(match quality {
            Quality::Standard => "Rápida",
            Quality::Detail => "Detalhada",
            Quality::Finish => "Acabamento",
        });
        let [nx, ny] = cells;
        let step = decimal_three(pitch[0].max(pitch[1]));
        let samples = self.text("amostras XY a cada");
        let mut description = format!("{quality} · {samples} {step} mm · {nx} × {ny}. ");
        if limited {
            description.push_str(self.text("Limite de detalhe para este tamanho de bloco."));
            description.push(' ');
        }
        description.push_str(
            self.text("Detalhes próximos desse espaçamento ou menores podem não aparecer."),
        );
        description
    }
}

// Number.toFixed(3) rounds exact ties away from zero. Scale the integer
// significand to avoid rounding a near-midpoint twice.
fn decimal_three(pitch: f64) -> String {
    let value = pitch.abs();
    if value >= 1e21 {
        return oficina_parity::length::format_length(pitch, "mm");
    }
    if !value.is_finite() {
        return value.to_string();
    }
    let bits = value.to_bits();
    let shift = 1075 - (bits >> 52) as i32;
    let scaled = u128::from((1 << 52) | (bits & ((1 << 52) - 1))) * 1000;
    let rounded = if shift >= 128 {
        0
    } else if shift > 0 {
        (scaled >> shift) + ((scaled >> (shift - 1)) & 1)
    } else {
        scaled << -shift
    };
    let sign = if pitch < 0. { "-" } else { "" };
    format!("{sign}{}.{:03}", rounded / 1000, rounded % 1000)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[cfg(feature = "detail-scene")]
    #[test]
    fn describes_the_visual_grid_and_formats_the_larger_stock_pitch() {
        use oficina_parity::cam::whole_grid::Quality;
        assert_eq!(
            Language::Pt.detail_description(Quality::Finish, [576, 576], [0.125, 0.125], false),
            "Acabamento · amostras XY a cada 0.125 mm · 576 × 576. \
             Detalhes próximos desse espaçamento ou menores podem não aparecer."
        );
        let limited =
            Language::En.detail_description(Quality::Standard, [18, 33], [0.0625, 0.04], true);
        assert!(limited.contains("0.063 mm · 18 × 33."));
        assert!(limited.contains("Detail limit for this stock size."));
        assert_eq!(decimal_three(1.2345), "1.234");
    }

    #[test]
    fn final_result_note_uses_the_relative_g54_top() {
        assert_eq!(
            Language::Pt.simulation_note(0.),
            "Topo inicial: G54 Z0.000 mm. Prévia geométrica da ferramenta, sem prever \
             rugosidade real, vibração ou flexão. Tempo estimado com os limites e aceleração \
             da máquina “CNC XYZ + A”. Inclui pausas do programa e o tempo configurado para \
             trocas manuais. O ajuste de cantos é uma aproximação; não configura nem reproduz \
             exatamente o CV do Mach3. A verificação de fixadores é separada: consulte \
             Configuração → Fixadores e o escopo do relatório."
        );
        assert!(Language::En
            .simulation_note(-0.0625)
            .contains("G54 Z-0.063 mm."));
    }

    #[test]
    fn resolves_each_generated_key_at_its_language_index() {
        let languages = [
            Language::Pt,
            Language::En,
            Language::Es,
            Language::De,
            Language::It,
            Language::Fr,
            Language::Ru,
            Language::Tr,
            Language::Pl,
            Language::ZhTw,
        ];
        assert_eq!(lighting::ROWS.len(), 7);
        assert_eq!(material::ROWS.len(), 13);
        assert_eq!(finish::ROWS.len(), 11);
        assert_eq!(view::ROWS.len(), 3);
        assert_eq!(end::ROWS.len(), 2);
        assert_eq!(workspace::ROWS.len(), 24);
        for (index, language) in languages.into_iter().enumerate() {
            for &(source, translations) in lighting::ROWS
                .iter()
                .chain(material::ROWS)
                .chain(finish::ROWS)
                .chain(view::ROWS)
                .chain(end::ROWS)
                .chain(workspace::ROWS)
            {
                assert_eq!(
                    language.text(source),
                    translations[index],
                    "{language:?} / {source}"
                );
            }
        }
        assert_eq!(Language::default(), Language::Pt);
        assert_eq!(Language::En.text("G54"), "G54");
    }

    #[cfg(target_os = "windows")]
    #[test]
    fn preference_text_and_selection_have_host_glyphs_in_all_ten_languages() {
        use egui::{Context, FontData, FontDefinitions, FontFamily, FontId};
        let path = std::path::PathBuf::from(std::env::var_os("WINDIR").unwrap()).join("Fonts");
        let mut definitions = FontDefinitions::default();
        let mut names = Vec::new();
        for name in ["segoeui.ttf", "seguisym.ttf", "msjh.ttc"] {
            let data = FontData::from_owned(std::fs::read(path.join(name)).unwrap());
            definitions.font_data.insert(name.into(), data.into());
            names.push(name.into());
        }
        definitions.families.insert(FontFamily::Proportional, names);
        let context = Context::default();
        context.set_fonts(definitions);
        let font = FontId::proportional(14.0);
        let mut output = context.run_ui(egui::RawInput::default(), |root| {
            let ctx = root.ctx();
            for code in PreferenceLanguage::ALL {
                let ui = Language::from(code);
                assert_eq!(PreferenceLanguage::from(ui), code);
                let chosen = ui.selected_operations(2, Some(3));
                let none = ui.text("Nenhuma operação selecionada. Marque as caixas na árvore para simular ou exportar.");
                assert_eq!(chosen, code.selected_operations(2, Some(3)));
                assert_eq!(ui.translated("G54"), "G54");
                for text in [
                    code.unit_text("Medida inválida"),
                    code.unit_text("Unidades do projeto"),
                    code.unit_text("Unidade do G-code"),
                    code.unit_text("Não foi possível salvar a preferência de unidade."),
                    ui.text("Colisão detectada"), ui.text("Revisar região"),
                    ui.text("Calcular percurso"), ui.text("Desatualizada"),
                    ui.text("Alterada"), ui.text("Calculada"), ui.text("Falta calcular"),
                    ui.text("Erro de cálculo"), ui.text("Calculando…"), &chosen, none,
                ] {
                    ctx.fonts_mut(|fonts| {
                        assert!(fonts.has_glyphs(&font, text), "{code:?}: {text}");
                        let galley = fonts.layout(text.to_owned(), font.clone(), egui::Color32::WHITE, 320.0);
                        assert!(!galley.is_empty() && galley.size().x <= 320.5, "{code:?}: {text}");
                    });
                }
            }
        });
        // This test inspects the galley only. There is no GPU submission.
        output.textures_delta.clear();
    }
}
