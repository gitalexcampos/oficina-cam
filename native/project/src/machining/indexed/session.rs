//! rotary.js::fit/create and rotary-guards.js::guardRotarySetup. The panel
//! entries use machine axes. Geometry, G54 and hole XY use the part frame.
use super::*;
use crate::machining::holes::tan;

pub(super) fn offset(axis: &Value, y: f64) -> f64 {
    if axis["orientation"] == "B" && y != 0. {
        -y
    } else {
        y
    }
}

pub(super) fn fit(model: &Value, rotation: Point, axis: &Value, cylinder: bool) -> Checked<Value> {
    let rotated = rotate(&encoded_mesh(model)?, rotation)?;
    let [mut length, mut width, mut height] = size(&rotated)?.map(|v| (v * 1000.).ceil() / 1000.);
    if axis["exampleHardware"] == true && axis["jaws"].is_object() {
        length += 2. * (number(&axis["jaws"]["depth"])? + 8.);
    }
    if cylinder {
        width = (hypot(width, height) * 1000.).ceil() / 1000.;
        height = width;
    }
    Ok(
        json!({"axis":"A","shape":if cylinder{"cylinder"}else{"box"},"width":width,"height":height,
        "length":length,"offsetY":0,"offsetZ":0,"fixtureRadius":0,"clearance":5,"degreesPerMinute":360,"reverse":false}),
    )
}

// Only the factory example adjusts its grip to fit the stock. Operator
// measurements are fixed and must pass the same jaw and gap tests as grip().
fn effective(config: &Value, axis: &Value) -> Checked<(Value, Value)> {
    let mut adjusted = axis.clone();
    let j = &axis["jaws"];
    let diameter = |v: &Value| -> Checked<f64> {
        if v.is_null() {
            Ok(0.)
        } else {
            number(&v["diameter"])
        }
    };
    let tail = &axis["tailstock"];
    let mut radius = number(&config["fixtureRadius"])?
        .max(diameter(&axis["chuck"])? / 2.)
        .max(diameter(tail)? / 2.);
    if !tail.is_null() {
        radius = radius.max(number(&tail["tipDiameter"])? / 2.);
    }
    if !j.is_null() {
        let width = number(&j["width"])?;
        if axis["exampleHardware"] == true {
            let count = number(&j["count"])?;
            let w = number(&config["width"])?;
            let mut opening = w;
            if config["shape"] == "box" {
                let h = number(&config["height"])?;
                let phase = number(&j["phase"])?;
                opening = 0.;
                for i in 0..count as usize {
                    let a = (phase + 360. * i as f64 / count) * PI / 180.;
                    let (sin, cos) = trig(a);
                    opening = opening.max(w * cos.abs() + h * sin.abs());
                }
            }
            adjusted["jaws"]["gripDiameter"] = json!(opening.max(width / tan(PI / count)));
        }
        let outer = number(&adjusted["jaws"]["gripDiameter"])? / 2. + number(&j["height"])?;
        radius = radius.max(hypot(outer, width / 2.));
        jaws(config, &adjusted)?;
    }
    let mut c = config.clone();
    c["fixtureRadius"] = json!(radius);
    if let Some(margin) = axis["safetyMargin"].as_f64() {
        if !axis["chuck"].is_null() || !tail.is_null() {
            c["clearance"] = json!(number(&config["clearance"])?.max(margin + 0.002));
        }
    }
    Ok((c, adjusted))
}

/// Live readout for the indexed editor. Do not change the machine snapshot.
pub fn indexed_stock(config: &Value, machine: &Value) -> Checked<(Value, Value)> {
    crate::document::machine(machine).map_err(|_| "invalid")?;
    effective(config, &machine["rotaryA"])
}

pub(super) struct Session<'a> {
    pub config: Value,
    pub machine: &'a Value,
    pub angle: f64,
    pub minimum: f64,
    model: &'a Value,
    rotation: Point,
    effective: Value,
    initial: Value,
}

impl<'a> Session<'a> {
    pub fn new(
        model: &'a Value,
        rotation: Point,
        machine: &'a Value,
        config: Value,
        angle: f64,
        stop: &dyn Fn() -> bool,
    ) -> Checked<Self> {
        poll(stop)?;
        let axis = &machine["rotaryA"];
        let (effective, _) = indexed_stock(&config, machine)?;
        if !axis.is_null() {
            travel(axis, angle)?;
        }
        let initial = resolve(
            model,
            &effective,
            &json!({"rotaryAngle":angle}),
            rotation,
            stop,
        )?;
        let width = number(&initial["view"]["model"]["size"][0])?;
        let minimum = (((number(&config["length"])? - width) * 500. - 1e-8).ceil() / 1000.).max(0.);
        Ok(Self {
            config,
            machine,
            angle,
            minimum,
            model,
            rotation,
            effective,
            initial,
        })
    }

    pub fn axis(&self) -> &Value {
        &self.machine["rotaryA"]
    }

    pub fn letter(&self) -> &str {
        if self.axis()["orientation"] == "B" {
            "B"
        } else {
            "A"
        }
    }

    pub fn check_angle(&self, angle: f64) -> Checked<()> {
        if self.axis().is_null() {
            Ok(())
        } else {
            travel(self.axis(), angle)
        }
    }

    pub fn at(&self, p: &Value, angle: f64, stop: &dyn Fn() -> bool) -> Checked<Value> {
        self.check_angle(angle)?;
        let mut params = p.clone();
        params["rotaryAngle"] = json!(angle);
        resolve(self.model, &self.effective, &params, self.rotation, stop)
    }

    pub fn summary(&self, can_orient: bool) -> Checked<Value> {
        let mut speed = number(&self.config["degreesPerMinute"])?;
        if let Some(max) = self.axis()["maxFeed"].as_f64() {
            speed = speed.min(max);
        }
        let b = self.letter() == "B";
        let y = offset(self.axis(), number(&self.config["offsetY"])?);
        Ok(
            json!({"view":self.initial["view"],"config":self.config,"effective":self.effective,
            "safety":self.initial["safety"],"radius":self.initial["radius"],"minimumSide":self.minimum,
            "degreesPerMinute":speed,"canOrient":can_orient,
            "frame":{"longitudinal":if b{"Y"}else{"X"},"transverse":if b{"X"}else{"Y"},"letter":self.letter(),"offsetY":y}}),
        )
    }
}
