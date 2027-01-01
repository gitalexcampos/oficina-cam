//! Recalculate the single saved XYZ operation. Never rebuild it from the
//! opening editor draft or read a persisted path.
use super::*;
use oficina_parity::render::face_preview::FaceView;

pub struct SavedFace<'a> {
    pub project: &'a str,
    pub model: &'a str,
    pub name: &'a str,
    pub tool: u64,
    pub diameter: f64,
}

/// A new projection is session state only. It cannot be added as a second
/// operation, serialized into the project or used to authorize NC output.
pub struct Recalculated {
    pub drawing: Preview,
    #[cfg(feature = "timing")]
    pub estimate: Estimate,
}

impl crate::PendingRecalculation {
    pub fn saved_face(&self) -> Result<SavedFace<'_>, Failure> {
        let op = &self.0["operations"][0];
        let read = |key: &str| self.0[key].as_str().ok_or(Failure::OutsideFixture);
        let fields = op["parameters"]
            .as_object()
            .ok_or(Failure::OutsideFixture)?;
        let diameter = fields["diameter"].as_f64().ok_or(Failure::OutsideFixture)?;
        if fields.len() != 50 || fields["operation"] != "face" || diameter != 6.5 {
            return Err(Failure::OutsideFixture);
        }
        Ok(SavedFace {
            project: read("name")?,
            model: read("modelName")?,
            name: op["name"].as_str().ok_or(Failure::OutsideFixture)?,
            tool: op["toolNumber"].as_u64().ok_or(Failure::OutsideFixture)?,
            diameter,
        })
    }

    fn face_view(&self) -> Result<(FaceView, Map<String, Value>), Failure> {
        let info = self.saved_face()?;

        let op = &self.0["operations"][0];
        let machine = &self.0["machine"];
        let mut fields = op["parameters"]
            .as_object()
            .ok_or(Failure::OutsideFixture)?
            .clone();
        if !op["selected"].is_boolean()
            || op["needsAreaReview"] != false
            || self.0["fixtures"].as_array().is_none_or(|f| !f.is_empty())
        {
            return Err(Failure::OutsideFixture);
        }
        // These dimensions belong to the machine, not the 48 worker fields.
        for key in ["holderDiameter", "holderLength"] {
            if fields.shift_remove(key).as_ref() != Some(&machine[key]) {
                return Err(Failure::OutsideFixture);
            }
        }
        let view = with_fields(&self.0["model"], &fields, info.diameter, flat_face_view)?;
        Ok((view, fields))
    }

    /// Reopen validated all fixture fields and the exact machine and model.
    /// Unresolved operations (added without calculating) are still outside this flow.
    pub fn recalculate_face(&self) -> Result<Recalculated, Failure> {
        let (view, _fields) = self.face_view()?;
        Ok(Recalculated {
            #[cfg(feature = "timing")]
            estimate: estimate_view(&self.0["machine"], &_fields, &view)?,
            drawing: view.preview,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::{fs, path::Path};

    #[test]
    fn reopened_motion_uses_the_original_worker_path() {
        let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../artifacts/131");
        let original = fs::read(root.join("project-oracle/sample/classic-before.ofcam")).unwrap();
        let host = Example::from_before(&original).unwrap();
        let copy = fs::read(root.join("ref-classic/demo.ofcam")).unwrap();
        let record = host.reopen(&copy).unwrap();
        let (view, _) = record.face_view().unwrap();
        let paths: Vec<Vec<[f64; 3]>> =
            serde_json::from_slice(&fs::read(root.join("ref-classic/after-path.json")).unwrap())
                .unwrap();
        assert_eq!(paths.len(), 1);
        assert_eq!((view.passes, view.points, view.moves.len()), (73, 146, 147));
        assert_eq!(paths[0].len(), view.points);
        for (i, target) in paths[0].iter().enumerate() {
            assert_eq!(
                view.moves[i].end.map(f64::to_bits),
                target.map(f64::to_bits),
                "arrival {i}"
            );
            assert_eq!(
                view.moves[i + 1].start.map(f64::to_bits),
                target.map(f64::to_bits),
                "departure {i}"
            );
        }
    }
}
