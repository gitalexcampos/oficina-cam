//! Changes that retain the resolved cutter. No new tool or operation is selected.
use super::*;

const INVALID: &str = "INVALID_ARGUMENT";
const TWIST: [&str; 4] = ["simple", "peck", "chipBreak", "dwell"];
const PAUSE: [&str; 3] = ["drillChipLift", "drillDwell", "drillDwellUnit"];

pub(super) fn cone(p: &mut Value) {
    if p["seatType"] != "countersink" {
        return;
    }
    let angle = p["seatAngle"].as_f64().unwrap_or_default();
    let offset = p["seatDiameter"]
        .as_f64()
        .zip(p["pilotDiameter"].as_f64())
        .map_or(0., |(d, b)| (d - b) / 2.);
    p["seatDepth"] = if offset > 0. && angle > 0. && angle < 180. {
        json!(offset / holes::slope_for_angle(angle))
    } else {
        Value::Null
    };
}

fn screw(p: &mut Value) -> Result<(), String> {
    if p.get("seatSize").is_none() || p["seatSize"] == "custom" {
        return Ok(());
    }
    let [pilot, cone_diameter, bore, depth, washer] = p["seatSize"]
        .as_str()
        .and_then(standards::screw)
        .ok_or(INVALID)?;
    p["pilotDiameter"] = json!(pilot);
    p["seatAngle"] = json!(90);
    match p["seatType"].as_str() {
        Some("countersink") => {
            p["seatDiameter"] = json!(cone_diameter);
            cone(p);
        }
        Some("counterbore") => {
            p["seatDiameter"] = json!(bore);
            p["seatDepth"] = json!(depth);
        }
        Some("spotface") => {
            p["seatDiameter"] = json!(washer + 1.);
            p["seatDepth"] = json!(0.2);
        }
        _ => return Err(INVALID.into()),
    }
    Ok(())
}

fn thread(p: &mut Value, reset: bool) -> Result<(), String> {
    let standard = p["threadStandard"].as_str().ok_or(INVALID)?;
    let external = p["threadSide"] == "external";
    if standard == "custom" {
        if reset {
            p["threadSize"] = json!("");
        }
        if external {
            p["pilotDiameter"] = p["threadDiameter"].clone();
        }
    } else {
        let sizes = standards::threads(standard);
        let size = if reset {
            sizes
                .iter()
                .find(|s| s.key.starts_with("1/4-"))
                .or_else(|| sizes.first())
        } else {
            sizes.iter().find(|s| p["threadSize"] == s.key.as_str())
        }
        .ok_or(INVALID)?;
        p["threadSize"] = json!(size.key);
        p["threadDiameter"] = json!(size.diameter);
        p["threadPitch"] = json!(size.pitch);
        p["pilotDiameter"] = json!(if external { size.diameter } else { size.pilot });
    }
    p["threadMinorDiameter"] = json!(0);
    Ok(())
}

impl Editor {
    pub fn cycle_options(&self, key: &str) -> Vec<String> {
        if !self.has_centers() {
            return vec![];
        }
        let tool = self.setting("tool");
        let op = self.setting("operation");
        let twist = tool == Some("drill")
            && self
                .setting("drillCycle")
                .is_some_and(|v| TWIST.contains(&v))
            && matches!(self.setting("drillKind"), None | Some("twist"));
        let options: &[&str] = match (op, key) {
            (Some("drill"), "drillCycle") if twist => &TWIST,
            (Some("drill"), "drillCycle")
                if tool == Some("flat")
                    && matches!(self.setting("drillCycle"), Some("simple" | "peck")) =>
            {
                &["simple", "peck"]
            }
            (Some("drill"), "drillDwellUnit")
                if twist && self.setting("drillCycle") == Some("dwell") =>
            {
                &["seconds", "milliseconds"]
            }
            (Some("bore"), "boreMode") => &["helical", "circular"],
            (Some("tap"), "tapKind")
                if tool == Some("tap")
                    && self.setting("libraryToolId").unwrap_or_default().is_empty() =>
            {
                &["cut", "form"]
            }
            (Some("thread" | "tap"), "threadHand") => &["right", "left"],
            (Some("thread"), "threadSide") => &["internal", "external"],
            (Some("thread"), "threadStandard") => &["iso", "fine", "unc", "unf", "custom"],
            (Some("thread"), "threadSize") => {
                return standards::threads(self.setting("threadStandard").unwrap_or_default())
                    .into_iter()
                    .map(|s| s.key)
                    .collect();
            }
            (Some("screwSeat"), "seatType")
                if tool == Some("flat")
                    && matches!(self.setting("seatType"), Some("counterbore" | "spotface")) =>
            {
                &["counterbore", "spotface"]
            }
            (Some("screwSeat"), "seatSize") => {
                return standards::SCREWS
                    .iter()
                    .copied()
                    .chain(["custom"])
                    .map(String::from)
                    .collect()
            }
            (Some("bore" | "screwSeat" | "thread"), "millDirection") => &["climb", "conventional"],
            _ => &[],
        };
        options.iter().copied().map(String::from).collect()
    }

    pub fn select_cycle_option(&mut self, key: &str, value: &str) -> Result<(), String> {
        if !self.cycle_options(key).iter().any(|v| v == value) {
            return Err(INVALID.into());
        }
        if self.setting(key) == Some(value) {
            return Ok(());
        }
        let mut p = self.parameters().ok_or(INVALID)?.clone();
        let mut hidden = self.hidden_cycle.clone();
        p[key] = json!(value);
        if p["operation"] == "drill" {
            if key == "drillCycle" {
                for field in PAUSE {
                    if let Some(old) = p.as_object_mut().ok_or(INVALID)?.shift_remove(field) {
                        hidden[field] = old;
                    }
                }
                let recall =
                    |field: &str, default: Value| hidden.get(field).cloned().unwrap_or(default);
                if value == "chipBreak" {
                    p["drillChipLift"] = recall("drillChipLift", json!(0.5));
                }
                if value == "dwell" {
                    p["drillDwell"] = recall("drillDwell", json!(0.5));
                    p["drillDwellUnit"] = recall("drillDwellUnit", json!("seconds"));
                }
                if p.get("drillPeck").is_none() {
                    p["drillPeck"] = json!(4);
                }
                // app.js keeps an explicit axial rate on a flat cutter.
                // Switching cycles must never supply a missing plunge.
                if p["tool"] == "drill" {
                    p["plunge"] = p["feed"].clone();
                }
            }
        } else {
            p["blankConfirmed"] = json!(false);
            match key {
                "tapKind" => {
                    for field in ["pilotDiameter", "tapLeadLength", "rpm", "feed", "plunge"] {
                        p[field] = Value::Null;
                    }
                }
                "threadStandard" | "threadSize" | "threadSide" => {
                    thread(&mut p, key == "threadStandard")?
                }
                "seatSize" | "seatType" => screw(&mut p)?,
                _ => (),
            }
        }
        self.change(p, None)?;
        self.hidden_cycle = hidden;
        Ok(())
    }
}
