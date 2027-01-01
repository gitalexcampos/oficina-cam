//! rotary.js::showMachine and rotary-guards.js::guardRotarySetup.
//! The note follows complete draft values. Only Apply may change the pose.
use super::*;
use oficina_project_probe::machining::indexed_stock;

// Number(gripDiameter.toFixed(3)) with the original binary value at a tie.
fn grip_label(diameter: f64) -> f64 {
    let lo = (diameter * 1000.).floor();
    (lo + f64::from(u8::from(diameter.mul_add(1000., -lo) >= 0.5))) / 1000.
}

impl Rotary {
    pub(super) fn refresh_notice(&mut self) {
        if let Ok(fields) = self.stock_fields() {
            self.notice = self
                .stock_notice(fields)
                .unwrap_or_else(|key| self.label(&key).into());
        }
    }

    fn stock_notice(&self, mut fields: Value) -> Result<String, String> {
        let machine = &self.request["machine"];
        fields["axis"] = json!("A");
        if self.axis() == "B" {
            fields["offsetY"] = json!(-fields["offsetY"].as_f64().ok_or("invalid")?);
        }
        let (config, axis) = indexed_stock(&fields, machine)?;
        let mut notes = Vec::new();
        if axis.is_object() {
            if let Some(name) = machine["name"].as_str().filter(|s| !s.is_empty()) {
                notes.push(name.to_owned());
            }
        }
        let example = axis["exampleHardware"] == true;
        for part in ["chuck", "jaws", "tip", "tailstock"] {
            if part == "jaws" && example && axis["jaws"].is_object() {
                let grip = axis["jaws"]["gripDiameter"].as_f64().ok_or("invalid")?;
                notes.push(format!("{} Ø{} mm", self.label(part), grip_label(grip)));
            } else if axis[part].is_object() || part == "tip" && axis["tailstock"].is_object() {
                notes.push(self.label(part).to_owned());
            }
        }
        let width = config["width"].as_f64().ok_or("invalid")?;
        let diameter = if config["shape"] == "box" {
            indexed_hypot(width, config["height"].as_f64().ok_or("invalid")?)
        } else {
            width
        };
        let radius = (diameter / 2.)
            .max(config["fixtureRadius"].as_f64().ok_or("invalid")?)
            .max(0.);
        notes.push(format!(
            "{} {} mm",
            self.label("envelope"),
            (radius * 1000.).ceil() / 1000.
        ));
        if axis.is_object() {
            notes.push(format!(
                "{} {}° … {}°",
                self.axis(),
                display(&axis["minAngle"]),
                display(&axis["maxAngle"])
            ));
        }
        let requested = config["degreesPerMinute"].as_f64().ok_or("invalid")?;
        if let Some(speed) = axis["maxFeed"].as_f64().filter(|v| *v < requested) {
            notes.push(format!("{} · {speed} °/min", self.label("limited")));
        }
        let hardware = axis["chuck"].is_object() || axis["tailstock"].is_object();
        if let Some(margin) = axis["safetyMargin"]
            .as_f64()
            .filter(|v| hardware && *v > 0.)
        {
            notes.push(format!("{} {margin} mm", self.label("safetyMargin")));
        }
        if axis["jaws"].is_object() {
            let check = json!({"probe":"grip","axis":axis,"config":config,"angle":self.applied["view"]["angle"]});
            if compare(check, || false)? == "gap" {
                notes.push(self.label("gap").into());
            }
        }
        let key = if example {
            "exampleNotice"
        } else if hardware {
            "hardware"
        } else {
            "manual"
        };
        notes.push(self.label(key).into());
        Ok(notes.join(" · "))
    }
}
