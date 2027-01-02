use super::{Point, Scratch, SCRATCH};
use crate::kernels::scoped;

#[derive(Default)]
pub(crate) struct Probes(Scratch);

impl Probes {
    pub(crate) fn set(&mut self, probes: &[Point; 12]) {
        self.0.probes = *probes;
    }
    pub(crate) fn run<T>(&mut self, f: impl FnOnce() -> T) -> T {
        scoped(&SCRATCH, &mut self.0, f)
    }
}
