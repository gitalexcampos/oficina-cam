//! The two existing simulation controls of an admitted XYZ document.
//! projectView (src/projects/project.js:798-809) validates the values.
//! Older documents with absent fields are outside this fixture's contract.
use super::{Confirmed, Error, PendingRecalculation};
use serde_json::Value;

const SPEEDS: [u16; 4] = [1, 10, 50, 200];

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct SimulationView {
    speed: u16,
    show_limits: bool,
}

impl SimulationView {
    pub fn new(speed: u16, show_limits: bool) -> Result<Self, Error> {
        if !SPEEDS.contains(&speed) {
            return Err(Error::InconsistentCopy);
        }
        Ok(Self { speed, show_limits })
    }

    pub fn speed(self) -> u16 {
        self.speed
    }

    pub fn show_limits(self) -> bool {
        self.show_limits
    }

    pub(super) fn read(doc: &Value) -> Result<Self, Error> {
        let view = &doc["view"];
        // Compare as JS numbers without coercing strings or truncating fractions.
        let number = view["simulationSpeed"]
            .as_f64()
            .ok_or(Error::InconsistentCopy)?;
        let speed = SPEEDS
            .into_iter()
            .find(|&candidate| f64::from(candidate) == number)
            .ok_or(Error::InconsistentCopy)?;
        let show_limits = view["showLimits"]
            .as_bool()
            .ok_or(Error::InconsistentCopy)?;
        Ok(Self { speed, show_limits })
    }

    pub(super) fn apply(self, doc: &mut Value) -> Result<(), Error> {
        // Validate both existing slots before replacing either value in place.
        Self::read(doc)?;
        let view = &mut doc["view"];
        view["simulationSpeed"] = Value::from(self.speed);
        view["showLimits"] = Value::from(self.show_limits);
        Ok(())
    }
}

impl Confirmed {
    pub fn set_simulation_view(&mut self, v: SimulationView) -> Result<(), Error> {
        v.apply(&mut self.0)
    }

    pub fn simulation_view(&self) -> Result<SimulationView, Error> {
        SimulationView::read(&self.0)
    }
}

impl PendingRecalculation {
    pub fn simulation_view(&self) -> Result<SimulationView, Error> {
        SimulationView::read(&self.0)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn replace_only_two_values_in_serialized_order() {
        let raw = r#"{"version":2,"view":{"yaw":0,"simulationSpeed":50,"contrast":60,"showLimits":true,"showTool":false},"operations":[]}"#;
        let mut doc = Confirmed(serde_json::from_str(raw).unwrap());
        for speed in [1, 10, 50, 200] {
            for limits in [true, false] {
                let view = SimulationView::new(speed, limits).unwrap();
                doc.set_simulation_view(view).unwrap();
                assert_eq!(doc.simulation_view().unwrap(), view);
                assert_eq!(view.speed(), speed);
                assert_eq!(view.show_limits(), limits);
                let expected = raw
                    .replace(":50,", &format!(":{speed},"))
                    .replace(":true,", &format!(":{limits},"));
                assert_eq!(doc.bytes().unwrap(), expected.as_bytes());
                let pending = PendingRecalculation(doc.0.clone());
                assert_eq!(pending.simulation_view().unwrap(), view);
            }
        }
    }

    #[test]
    fn reject_invalid_or_absent_slots_without_partial_updates() {
        for speed in [0, 17, 201, u16::MAX] {
            assert_eq!(
                SimulationView::new(speed, true),
                Err(Error::InconsistentCopy)
            );
        }
        let replacement = SimulationView::new(200, false).unwrap();
        for mut doc in [
            json!({}),
            json!({"view": null}),
            json!({"view": []}),
            json!({"view": {"showLimits": true}}),
            json!({"view": {"simulationSpeed": 50}}),
            json!({"view": {"simulationSpeed": "50", "showLimits": true}}),
            json!({"view": {"simulationSpeed": 17, "showLimits": true}}),
            json!({"view": {"simulationSpeed": 50.1, "showLimits": true}}),
            json!({"view": {"simulationSpeed": 50, "showLimits": 1}}),
            json!({"view": {"simulationSpeed": 50, "showLimits": "true"}}),
            json!({"view": {"simulationSpeed": 50, "showLimits": null}}),
        ] {
            let before = doc.to_string();
            assert_eq!(SimulationView::read(&doc), Err(Error::InconsistentCopy));
            assert_eq!(replacement.apply(&mut doc), Err(Error::InconsistentCopy));
            assert_eq!(doc.to_string(), before);
        }
    }
}
