use super::*;

fn caption(key: &str) -> &str {
    match key {
        "simple" => "Furação simples",
        "peck" => "Furação profunda",
        "chipBreak" => "Quebra de cavaco",
        "dwell" => "Pausa no fundo",
        "seconds" => "Segundos",
        "milliseconds" => "Milissegundos",
        "helical" => "Helicoidal",
        "circular" => "Camadas circulares",
        "counterbore" => "Rebaixo cilíndrico",
        "spotface" => "Faceamento localizado",
        "climb" => "Concordante",
        "conventional" => "Discordante",
        "internal" => "Interna",
        "external" => "Externa",
        "right" => "Direita",
        "left" => "Esquerda",
        "iso" => "ISO métrica",
        "fine" => "ISO métrica fina",
        "unc" => "UNC",
        "unf" => "UNF",
        "custom" => "Personalizada",
        "cut" => "Macho de corte",
        "form" => "Macho de conformação",
        v => v,
    }
}

impl OperationPanel {
    pub(super) fn variant_controls(&mut self, ui: &mut Ui, lang: Language) {
        let mut selected = None;
        ui.horizontal_wrapped(|ui| {
            for (key, label) in [
                ("drillCycle", "Ciclo de furação"),
                ("drillDwellUnit", "Unidade de G4 no Mach3"),
                ("boreMode", "Estratégia do furo"),
                ("seatType", "Tipo de alojamento"),
                ("seatSize", "Medida do parafuso"),
                ("threadSide", "Tipo de rosca"),
                ("threadHand", "Sentido da rosca"),
                ("tapKind", "Tipo de macho"),
                ("threadStandard", "Padrão de rosca"),
                ("threadSize", "Medida da rosca"),
                ("millDirection", "Direção de corte"),
            ] {
                let options = self.editor.cycle_options(key);
                if options.is_empty() {
                    continue;
                }
                let current = self.editor.setting(key).unwrap_or_default();
                let label = ui.label(lang.text(label));
                let reply = egui::ComboBox::from_id_salt(key)
                    .selected_text(lang.translated(caption(current)))
                    .height(460.)
                    .show_ui(ui, |ui| {
                        for value in options {
                            let choice = ui.selectable_label(
                                value == current,
                                lang.translated(caption(&value)),
                            );
                            if ui.is_rect_visible(choice.rect) {
                                self.targets
                                    .insert(format!("{key}:{value}"), choice.rect.center());
                            }
                            if choice.clicked() && value != current {
                                selected = Some((key, value));
                            }
                        }
                    })
                    .response
                    .labelled_by(label.id);
                self.targets.insert(key.into(), reply.rect.center());
            }
        });
        if let Some((key, value)) = selected {
            self.failure = self.editor.select_cycle_option(key, &value).err();
            if self.failure.is_none() {
                // Keep partial typing in unrelated fields. Rebuild only the
                // controls of the newly selected cycle or nominal size.
                let old = std::mem::take(&mut self.fields);
                self.picker.refresh(&self.editor);
                self.reload();
                for f in old.into_iter().filter(|f| !f.valid) {
                    let replaced = match key {
                        "threadStandard" | "threadSize" | "threadSide" => {
                            matches!(
                                f.key,
                                "threadDiameter"
                                    | "threadPitch"
                                    | "pilotDiameter"
                                    | "threadMinorDiameter"
                            ) && self.editor.setting("threadStandard") != Some("custom")
                        }
                        "seatSize" | "seatType" => {
                            matches!(
                                f.key,
                                "seatAngle" | "seatDepth" | "seatDiameter" | "pilotDiameter"
                            ) && self
                                .editor
                                .setting("seatSize")
                                .is_some_and(|s| s != "custom")
                        }
                        _ => false,
                    };
                    if !replaced {
                        if let Some(field) = self.fields.iter_mut().find(|field| field.key == f.key)
                        {
                            *field = f;
                        }
                    }
                }
            }
        }
    }
}
