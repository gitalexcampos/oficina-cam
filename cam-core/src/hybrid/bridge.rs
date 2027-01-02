use super::{SIZE, TABLE};
use crate::kernels::scoped;

pub(crate) const LENGTH: usize = SIZE;

/// Only hybrid stocks need the table, so it is allocated on the first use.
#[derive(Default)]
pub(crate) struct Table(Vec<f64>);

impl Table {
    pub(crate) fn values(&mut self) -> &mut [f64] {
        self.0.resize(SIZE, 0.);
        &mut self.0
    }
    pub(crate) fn run<T>(&mut self, f: impl FnOnce() -> T) -> T {
        self.values();
        scoped(&TABLE, &mut self.0, f)
    }
}
