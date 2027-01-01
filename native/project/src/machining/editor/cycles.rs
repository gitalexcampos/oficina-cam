//! Numeric controls for a resolved XYZ tool. No tool, cycle or operation change.
use super::*;
type Caption = (&'static str, &'static str);

impl Editor {
    pub fn cycle_fields(&self) -> Vec<Caption> {
        let mut fields = Vec::new();
        if !self.has_centers() {
            return fields;
        }
        let op = self.setting("operation");
        let pilot_depth = ("drillPilotDepth", "Profundidade útil do pré-furo · mm");
        match op {
            Some("drill") if self.setting("tool") == Some("drill") => {
                fields.push(("drillRetract", "Retração acima do furo · mm"));
                match self.setting("drillCycle") {
                    Some("peck" | "chipBreak") => {
                        fields.push(("drillPeck", "Passo máximo de furação · mm"));
                        if self.setting("drillCycle") == Some("chipBreak") {
                            fields.push(("drillChipLift", "Retração curta · mm"));
                        }
                    }
                    Some("dwell") => fields.push(("drillDwell", "Pausa por furo · s")),
                    Some("ream" | "countersink") => {
                        fields.extend([("pilotDiameter", "Diâmetro do pré-furo · mm"), pilot_depth])
                    }
                    _ => (),
                }
            }
            Some("tap") => fields.extend([
                ("drillRetract", "Altura de partida · mm"),
                ("pilotDiameter", "Pré-furo · Ø mm"),
                pilot_depth,
                ("tapLeadLength", "Entrada do macho · mm"),
            ]),
            Some("thread" | "bore") => {
                if op == Some("bore") {
                    fields.extend([
                        ("boreDiameter", "Ø final · mm"),
                        ("axialAllowance", "Sobremetal axial · mm"),
                    ]);
                } else {
                    let clearance = if self.setting("threadSide") == Some("external") {
                        "Folga radial livre · mm"
                    } else {
                        "Folga abaixo da ponta · mm"
                    };
                    fields.extend([
                        ("threadStarts", "Entradas da rosca"),
                        ("threadPasses", "Passadas radiais"),
                        ("holeClearance", clearance),
                    ]);
                }
                let caption =
                    if op == Some("thread") && self.setting("threadSide") == Some("external") {
                        "Ø ressalto · mm"
                    } else {
                        "Ø pré-furo · mm"
                    };
                fields.extend([
                    ("pilotDiameter", caption),
                    ("finishPasses", "Repetições de acabamento"),
                    ("radialCorrection", "Correção do raio · mm"),
                ]);
            }
            Some("screwSeat") => {
                if self.setting("seatType") == Some("countersink") {
                    fields.push(("seatTipOffset", "Deslocamento da ponta · mm"));
                } else {
                    fields.push(("seatDepth", "Profundidade do alojamento · mm"));
                }
                fields.push(("seatPilotDepth", "Profundidade livre do pré-furo · mm"));
            }
            _ => (),
        }
        fields.retain(|(key, _)| self.field(key).is_some());
        fields
    }

    /// The handlers in drill-cycles-ui, tapping-ui, hole-milling-ui and
    /// screw-seat-ui clear these checkboxes even during an incomplete edit.
    pub fn edit_cycle(&mut self, key: &str, value: Option<f64>) -> Result<(), String> {
        let mut p = self.parameters().ok_or("INVALID_ARGUMENT")?.clone();
        let op = self.setting("operation");
        let extra = self.cycle_fields().iter().any(|(field, _)| *field == key);
        let linked = match op {
            Some("drill") => key == "feed" && self.setting("tool") == Some("drill"),
            Some("tap") => key == "rpm",
            Some("screwSeat") => matches!(key, "depth" | "step"),
            _ => false,
        };
        if !self.has_centers()
            || !(extra || linked)
            || self.field(key).is_none()
            || value.is_some_and(|v| !v.is_finite())
        {
            return Err("INVALID_ARGUMENT".into());
        }
        if let Some(n) = value {
            p[key] = json!(n);
            if key == "seatDepth" && p.get("seatSize").is_some() {
                p["seatSize"] = json!("custom");
            }
            if op == Some("drill") && key == "feed" {
                p["plunge"] = json!(n);
            }
        }
        if op == Some("tap") && key == "rpm" {
            let pitch = self.field("threadPitch").unwrap_or_default();
            let rpm = value.unwrap_or_default();
            let feed = rpm * pitch;
            let valid = rpm.fract() == 0. && rpm > 0. && rpm <= 1e6 && pitch > 0. && feed <= 1e6;
            let speed = if valid { json!(feed) } else { Value::Null };
            p["feed"] = speed.clone();
            p["plunge"] = speed;
        }
        if op != Some("drill") || matches!(key, "pilotDiameter" | "drillPilotDepth") {
            p["blankConfirmed"] = json!(false);
        }
        self.change(p, None)
    }
}
