use super::{anchors_len, anchors_pop, anchors_push, anchors_reset, Frontier, FRONTIER};
use crate::kernels::scoped;

#[derive(Default)]
pub(crate) struct Anchors(Frontier);

impl Anchors {
    pub(crate) fn reset(&mut self) {
        scoped(&FRONTIER, &mut self.0, anchors_reset);
    }
    pub(crate) fn push(&mut self, x: f64, y: f64) {
        scoped(&FRONTIER, &mut self.0, || anchors_push(x, y));
    }
    pub(crate) fn len(&mut self) -> u32 {
        scoped(&FRONTIER, &mut self.0, anchors_len)
    }
    pub(crate) fn pop(&mut self, x: f64, y: f64, penalty: f64, cap: f64) -> Option<u32> {
        if self.0.pending.is_empty() {
            return None;
        }
        Some(scoped(&FRONTIER, &mut self.0, || {
            anchors_pop(x, y, penalty, cap)
        }))
    }
}
