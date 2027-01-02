//! Direct cycle/seat replacements (drill-cycles-ui.js and selectSeatTool).
//! The live picker supplies its library. No automatic choice is an Apply event.
use super::*;
use crate::program::ToolNumberRequest;
use crate::tooling::Library;

const INVALID: &str = "INVALID_ARGUMENT";
const NOTE: &str =
    "Exemplo sem vínculo com a biblioteca. Confira a ferramenta real, o número T e os avanços.";

impl Editor {
    fn switch_available(&self) -> bool {
        self.setup.is_some()
            && self.has_centers()
            && self.setting("workbench").is_none_or(|v| v == "xyz")
    }

    pub fn seat_example_available(&self) -> bool {
        self.switch_available()
            && self.setting("operation") == Some("screwSeat")
            && self.setting("seatType") == Some("countersink")
            && self.field("seatAngle") == Some(90.)
            && self.parameters().is_some_and(holes::incompatible_seat)
    }

    pub fn seat_example_note(&self) -> Option<&'static str> {
        (self.switch_available()
            && self.setting("operation") == Some("screwSeat")
            && self.setting("seatType") == Some("countersink")
            && self.setting("libraryToolId").unwrap_or_default().is_empty())
        .then_some(NOTE)
    }

    pub fn variant_options(&self, key: &str) -> Vec<String> {
        if self.switch_available() {
            let options: &[&str] = match (self.setting("operation"), key) {
                (Some("drill"), "drillCycle")
                    if matches!(self.setting("tool"), Some("drill" | "flat")) =>
                {
                    &[
                        "simple",
                        "peck",
                        "chipBreak",
                        "dwell",
                        "center",
                        "countersink",
                        "ream",
                    ]
                }
                (Some("screwSeat"), "seatType")
                    if matches!(self.setting("tool"), Some("flat" | "vbit")) =>
                {
                    &["counterbore", "countersink", "spotface"]
                }
                _ => return self.cycle_options(key),
            };
            return options.iter().copied().map(String::from).collect();
        }
        self.cycle_options(key)
    }

    /// Returns whether the cutter controls have been replaced.
    pub fn select_variant(
        &mut self,
        key: &str,
        next: &str,
        library: &Library,
    ) -> Result<bool, String> {
        if !self.switch_available() || !matches!(key, "seat-example" | "seatType" | "drillCycle") {
            self.select_cycle_option(key, next)?;
            return Ok(false);
        }
        let example = key == "seat-example";
        if example {
            if !self.seat_example_available() || !next.is_empty() {
                return Err(INVALID.into());
            }
        } else if !self.variant_options(key).iter().any(|v| v == next) {
            return Err(INVALID.into());
        } else if self.setting(key) == Some(next) {
            return Ok(false);
        }
        let request = match key {
            "seat-example" => ToolNumberRequest::SeatExample,
            "seatType" => ToolNumberRequest::SeatType(next),
            "drillCycle" => ToolNumberRequest::DrillCycle(next),
            _ => return Err(INVALID.into()),
        };
        let ticket = self.program.editor_ticket().ok_or(INVALID)?;
        let plan = self
            .program
            .preview_tool_number(&ticket, library, request)
            .map_err(|e| match e {
                Refusal::Tool(s) => self.language.text(&s).into(),
                other => message(self.language, other),
            })?;
        if plan.retained {
            self.select_cycle_option(key, next)?;
            return Ok(false);
        }
        let mut p = self.parameters().ok_or(INVALID)?.clone();
        let mut hidden = self.hidden_cycle.clone();
        let drill = key == "drillCycle";
        let tool = if example {
            json!({"tool":"vbit","vAngle":90,"diameter":16,"tipDiameter":0.2,"flute":7.9,
                "shankDiameter":8,"reach":25,"flutes":2,"rpm":6000,"feed":240,"plunge":80})
        } else if drill {
            let kind = crate::program::drill_kind(next).map_err(|_| INVALID)?;
            p[key] = json!(next);
            library.default_tool("drill", Some(kind))?
        } else {
            p[key] = json!(next);
            variants::screw(&mut p)?;
            if next == "countersink" {
                variants::cone(&mut p);
            }
            library.default_tool("screwSeat", Some(next))?
        };
        if plan.library_id.as_deref() != tool["id"].as_str()
            || !Library::listed(&tool, &p, false)
            || drill && tool["tool"] != "drill"
        {
            return Err(INVALID.into());
        }
        let fields = p.as_object_mut().ok_or(INVALID)?;
        for name in [
            "vAngle",
            "tipDiameter",
            "drillKind",
            "drillAngle",
            "drillTipDiameter",
            "drillPilotAngle",
            "drillPilotLength",
        ] {
            fields.shift_remove(name);
            if let Some(value) = tool.get(name) {
                fields.insert(name.into(), value.clone());
            }
        }
        for name in [
            "tool",
            "diameter",
            "flute",
            "feed",
            "plunge",
            "rpm",
            "reach",
            "shankDiameter",
        ] {
            p[name] = tool[name].clone();
        }
        p["libraryToolId"] = json!(plan.library_id.unwrap_or_default());
        p["flutes"] = tool.get("flutes").cloned().unwrap_or(json!(2));
        p["taperAngle"] = tool.get("taperAngle").cloned().unwrap_or(json!(5));
        if drill {
            for name in ["drillPilotAngle", "drillPilotLength"] {
                hidden.as_object_mut().ok_or(INVALID)?.shift_remove(name);
            }
            for name in ["pilotDiameter", "drillPilotDepth", "blankConfirmed"] {
                p.as_object_mut().ok_or(INVALID)?.shift_remove(name);
            }
            if matches!(next, "ream" | "countersink") {
                p["pilotDiameter"] = Value::Null;
                p["drillPilotDepth"] = Value::Null;
                p["blankConfirmed"] = json!(false);
            }
            if p["drillKind"] == "twist" {
                p.as_object_mut().ok_or(INVALID)?.shift_remove("drillKind");
            }
            variants::drill_fields(&mut p, &mut hidden, next)?;
        } else {
            p["blankConfirmed"] = json!(false);
            p["step"] = json!(p["diameter"].as_f64().ok_or(INVALID)? / 4.);
        }
        self.program
            .replace_cycle(&ticket, p, plan.number)
            .map_err(|e| message(self.language, e))?;
        self.number_replaced();
        self.hidden_cycle = hidden;
        self.executor.cancel();
        Ok(true)
    }
}
