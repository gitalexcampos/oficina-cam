//! FRT-09. The approved input copy stays immutable. Only the program owns
//! selection, revision, and calculated path. No mutable project handle is exposed.
use super::{Failure, Recalculated, SavedFace};
use crate::{
    program::{Outcome, Program},
    PendingRecalculation,
};

pub struct FaceSession {
    source: PendingRecalculation,
    program: Program<Recalculated>,
}

impl FaceSession {
    pub fn open(source: PendingRecalculation) -> Result<Self, Failure> {
        source.saved_face()?;
        let rows = source.0["operations"]
            .as_array()
            .ok_or(Failure::OutsideFixture)?;
        let program =
            Program::open(rows, Default::default()).map_err(|_| Failure::OutsideFixture)?;
        Ok(Self { source, program })
    }
    pub fn saved_face(&self) -> Result<SavedFace<'_>, Failure> {
        self.source.saved_face()
    }
    pub fn operation_id(&self) -> u64 {
        self.source.operation_id()
    }
    pub fn revision(&self) -> u64 {
        self.program.changes().revision
    }
    pub fn selected(&self) -> bool {
        self.program.operation(self.operation_id()).unwrap()["selected"] == true
    }
    pub fn highlighted(&self) -> bool {
        self.program.highlight() == Some(self.operation_id())
    }
    pub fn result(&self) -> Option<&Recalculated> {
        self.program.result(self.operation_id())
    }
    pub fn visible(&self) -> Option<&Recalculated> {
        self.program.visible(self.operation_id())
    }
    pub fn eligible(&self) -> bool {
        self.program.eligible(|ids| ids == [self.operation_id()])
    }
    pub fn state(&self) -> &'static str {
        self.program
            .state(self.operation_id())
            .expect("admitted face")
            .key()
    }
    pub fn safe_z(&self) -> f64 {
        // Only the exact stock/model-top setup with zero top allowance is admitted.
        self.source.0["operations"][0]["parameters"]["safe"]
            .as_f64()
            .expect("qualified setup")
    }
    pub fn select(&mut self, selected: bool) -> Result<(), Failure> {
        self.program
            .select(self.operation_id(), selected)
            .map_err(|_| Failure::OutsideFixture)
    }
    pub fn bytes(&self) -> Result<Vec<u8>, Failure> {
        let mut copy = self.source.0.clone();
        copy["operations"][0]["selected"] = self.selected().into();
        Ok(crate::encode(&copy)?)
    }
    pub fn calculate(&mut self) -> Result<(), Failure> {
        let job = self
            .program
            .recalculate(None)
            .map_err(|_| Failure::OutsideFixture)?;
        // face_view verifies the actual holder and requires the fixture list to be empty.
        let view = match self.source.recalculate_face() {
            Ok(view) => view,
            Err(e) => {
                self.program.cancel();
                return Err(e);
            }
        };
        let has_motion = view.drawing.motion_count > 0;
        let checked = Outcome::checked(view, has_motion, true, true);
        self.program
            .finish(&job, Ok(checked), None)
            .map_err(|_| Failure::OutsideFixture)?;
        Ok(())
    }
}
