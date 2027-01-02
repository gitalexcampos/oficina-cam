//! Numeric controls for a resolved XYZ tool.
use super::*;
type Caption = (&'static str, &'static str);

impl Editor {
    pub fn hidden_pilot(&self, key: &str) -> bool {
        matches!(key, "drillPilotLength" | "drillPilotAngle")
            && !self.field("drillTipDiameter").is_some_and(|v| v > 0.)
    }
    pub fn awaiting_measurement(&self, key: &str) -> bool {
        match self.setting("operation") {
            Some("tap") => {
                matches!(
                    key,
                    "rpm"
                        | "feed"
                        | "tapLeadLength"
                        | "pilotDiameter"
                        | "threadPitch"
                        | "drillPilotDepth"
                ) && self.parameters().and_then(|p| p.get(key)) == Some(&Value::Null)
            }
            Some("drill") => {
                (matches!(key, "feed" | "rpm")
                    || self.setup.is_some()
                        && matches!(self.setting("drillCycle"), Some("ream" | "countersink"))
                        && matches!(key, "pilotDiameter" | "drillPilotDepth"))
                    && self.parameters().and_then(|p| p.get(key)) == Some(&Value::Null)
                    || self.setting("drillCycle") == Some("center")
                        && matches!(key, "drillPilotAngle" | "drillPilotLength")
            }
            _ => false,
        }
    }

    pub fn drilling_controls(&self) -> bool {
        self.has_centers()
            && self.setting("operation") == Some("drill")
            && (self.setting("tool") == Some("drill")
                || self.setting("tool") == Some("flat")
                    && matches!(self.setting("drillCycle"), Some("simple" | "peck")))
    }

    pub fn cycle_fields(&self) -> Vec<Caption> {
        let mut fields = Vec::new();
        if !self.has_centers() {
            return fields;
        }
        let op = self.setting("operation");
        let pilot_depth = ("drillPilotDepth", "Profundidade útil do pré-furo · mm");
        match op {
            Some("drill") if self.drilling_controls() => {
                fields.push(("safe", "Z seguro para deslocamento · mm"));
                fields.push(("drillRetract", "Retração acima do furo · mm"));
                if self.setting("tool") == Some("drill")
                    && self.setting("libraryToolId").unwrap_or_default().is_empty()
                {
                    fields.push(("drillAngle", "Ângulo total da ponta · °"));
                    match self.setting("drillCycle") {
                        Some("center") => fields.extend([
                            ("drillTipDiameter", "Ø piloto · mm"),
                            ("drillPilotLength", "Comprimento do piloto · mm"),
                            ("drillPilotAngle", "Ângulo do piloto · °"),
                        ]),
                        Some("ream" | "countersink") => {
                            fields.push(("drillTipDiameter", "Diâmetro da ponta · mm"))
                        }
                        _ => (),
                    }
                }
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
                ("threadPitch", "Passo · mm/volta"),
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
                    if self.setting("tool") == Some("threadMill")
                        && self.setting("libraryToolId").unwrap_or_default().is_empty()
                    {
                        fields.extend([
                            ("threadAngle", "Ângulo do perfil · °"),
                            ("threadTeeth", "Dentes axiais · 1 = perfil único"),
                            ("threadPitchMin", "Passo mínimo da fresa · mm"),
                            ("threadPitchMax", "Passo máximo da fresa · mm"),
                        ]);
                    }
                    fields.extend([
                        ("threadDiameter", "Ø nominal · mm"),
                        ("threadPitch", "Passo da rosca · mm"),
                    ]);
                    if self.setting("threadSide") == Some("external") {
                        fields.push(("threadMinorDiameter", "Ø menor · 0 = automático"));
                    }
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
                fields.extend([
                    ("seatDiameter", "Ø do alojamento · mm"),
                    ("pilotDiameter", "Ø pré-furo · mm"),
                ]);
                if self.setting("seatType") == Some("countersink") {
                    fields.push(("seatAngle", "Ângulo total · °"));
                    fields.push(("seatTipOffset", "Deslocamento da ponta · mm"));
                } else {
                    fields.push(("seatDepth", "Profundidade do alojamento · mm"));
                }
                fields.push(("seatPilotDepth", "Profundidade livre do pré-furo · mm"));
            }
            _ => (),
        }
        fields.retain(|(key, _)| self.field(key).is_some() || self.awaiting_measurement(key));
        fields
    }

    /// The handlers in drill-cycles-ui, tapping-ui, hole-milling-ui and
    /// screw-seat-ui clear these checkboxes even during an incomplete edit.
    pub fn edit_cycle(&mut self, key: &str, value: Option<f64>) -> Result<(), String> {
        let mut p = self.parameters().ok_or("INVALID_ARGUMENT")?.clone();
        let op = self.setting("operation");
        let extra = self.cycle_fields().iter().any(|(field, _)| *field == key);
        let linked = match op {
            Some("drill") => matches!(key, "feed" | "rpm") && self.drilling_controls(),
            Some("tap") => key == "rpm",
            Some("screwSeat") => matches!(key, "depth" | "step"),
            _ => false,
        };
        if !self.has_centers()
            || !(extra || linked)
            || self.locked_size(key)
            || self.hidden_pilot(key)
            || (self.field(key).is_none() && !self.awaiting_measurement(key))
            || value.is_some_and(|v| !v.is_finite())
        {
            return Err("INVALID_ARGUMENT".into());
        }
        if let Some(n) = value {
            p[key] = json!(n);
            if op == Some("screwSeat")
                && matches!(
                    key,
                    "seatDepth" | "pilotDiameter" | "seatAngle" | "seatDiameter"
                )
            {
                if p.get("seatSize").is_some() {
                    p["seatSize"] = json!("custom");
                }
                variants::cone(&mut p);
            }
            if op == Some("drill") && key == "feed" {
                p["plunge"] = json!(n);
            }
        }
        if op == Some("tap") && matches!(key, "rpm" | "threadPitch") {
            if key == "threadPitch" {
                p["pilotDiameter"] = Value::Null;
                p["tapLeadLength"] = Value::Null;
            }
            if value.is_none() {
                p[key] = Value::Null;
            }
            let pitch = p["threadPitch"].as_f64().unwrap_or_default();
            let rpm = p["rpm"].as_f64().unwrap_or_default();
            let feed = rpm * pitch;
            let valid = rpm.fract() == 0. && rpm > 0. && rpm <= 1e6 && pitch > 0. && feed <= 1e6;
            let speed = if valid { json!(feed) } else { Value::Null };
            p["feed"] = speed.clone();
            p["plunge"] = speed;
        }
        if op != Some("drill")
            || (matches!(
                key,
                "pilotDiameter" | "drillPilotDepth" | "drillAngle" | "drillTipDiameter"
            ) && matches!(self.setting("drillCycle"), Some("countersink" | "ream")))
        {
            p["blankConfirmed"] = json!(false);
        }
        if op == Some("drill")
            && key == "drillTipDiameter"
            && self.setting("drillCycle") == Some("center")
        {
            let mut hidden = self.hidden_cycle.clone();
            for field in ["drillPilotAngle", "drillPilotLength"] {
                if value.is_some_and(|v| v > 0.) {
                    if p.get(field).is_none() {
                        p[field] = hidden[field].clone();
                    }
                } else if let Some(old) = p
                    .as_object_mut()
                    .ok_or("INVALID_ARGUMENT")?
                    .shift_remove(field)
                {
                    hidden[field] = old;
                }
            }
            self.change(p, None)?;
            self.hidden_cycle = hidden;
            return Ok(());
        }
        self.change(p, None)
    }

    pub fn locked_size(&self, key: &str) -> bool {
        if self.setting("operation") == Some("tap") && key == "threadPitch" {
            return !self.setting("libraryToolId").unwrap_or_default().is_empty();
        }
        self.setting("operation") == Some("thread")
            && matches!(key, "threadDiameter" | "threadPitch")
            && self
                .setting("threadStandard")
                .is_some_and(|v| v != "custom")
    }
}
