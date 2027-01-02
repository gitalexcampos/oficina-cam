use super::{Buffer, BATCH, MAX_TURNS};
use crate::kernels::scoped;

pub(crate) struct Batch(Buffer);

impl Default for Batch {
    fn default() -> Self {
        Self([0.; MAX_TURNS * 4])
    }
}

impl Batch {
    pub(crate) fn fill(&mut self, rows: &[[f64; 4]]) {
        assert!(rows.len() <= MAX_TURNS, "too many directions");
        assert!(
            rows.iter().all(|r| (0. ..32.).contains(&r[2])),
            "heading outside the sample table"
        );
        self.0[..rows.len() * 4].copy_from_slice(rows.as_flattened());
    }
    pub(crate) fn ranked(&self, n: usize) -> &[f64] {
        &self.0[..n]
    }
    pub(crate) fn run<T>(&mut self, f: impl FnOnce() -> T) -> T {
        scoped(&BATCH, &mut self.0, f)
    }
}
