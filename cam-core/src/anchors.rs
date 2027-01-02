//! Local wave frontier. IDs refer to the JS anchor array for a single pass.
use std::cell::RefCell;

#[derive(Default)]
struct Frontier {
    points: Vec<[f64; 2]>,
    pending: Vec<u32>,
}

impl Frontier {
    fn push(&mut self, x: f64, y: f64) {
        self.pending.push(self.points.len() as u32);
        self.points.push([x, y]);
    }

    fn pop(&mut self, x: f64, y: f64, penalty: f64, cap: f64) -> u32 {
        let last = self.pending.len() - 1;
        let mut selected = last;
        let mut best = f64::INFINITY;
        // Age counts remaining entries, not original IDs. Newest wins ties.
        for (offset, &id) in self.pending.iter().rev().take(4096).enumerate() {
            let age = (offset as f64 * penalty).min(cap);
            if age >= best {
                break;
            }
            let [px, py] = self.points[id as usize];
            let dx = px - x;
            let dy = py - y;
            let score = dx * dx + dy * dy + age;
            if score < best {
                best = score;
                selected = last - offset;
            }
        }
        // Preserve insertion order for the next scan. Move at most 4095 IDs.
        self.pending.remove(selected)
    }
}

thread_local! {
    static FRONTIER: RefCell<Frontier> = RefCell::new(Frontier::default());
}

#[no_mangle]
pub extern "C" fn anchors_reset() {
    FRONTIER.with_borrow_mut(|f| {
        f.points.clear();
        f.pending.clear();
    });
}

#[no_mangle]
pub extern "C" fn anchors_push(x: f64, y: f64) {
    FRONTIER.with_borrow_mut(|f| f.push(x, y));
}

#[no_mangle]
pub extern "C" fn anchors_len() -> u32 {
    FRONTIER.with_borrow(|f| f.pending.len() as u32)
}

#[no_mangle]
pub extern "C" fn anchors_pop(x: f64, y: f64, penalty: f64, cap: f64) -> u32 {
    FRONTIER.with_borrow_mut(|f| f.pop(x, y, penalty, cap))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn preserves_order_and_caps_planar_age() {
        anchors_reset();
        for x in [0., -1., 1.] {
            anchors_push(x, 0.);
        }
        assert_eq!(anchors_pop(0., 0., 1., f64::INFINITY), 2);
        assert_eq!(anchors_pop(0., 0., 1., 0.5), 0);
        anchors_push(1., 0.);
        assert_eq!(anchors_pop(0., 0., 0., 0.), 3);
        assert_eq!(anchors_pop(0., 0., 0., 0.), 1);
        assert_eq!(anchors_len(), 0);
    }

    #[test]
    fn limits_scan_and_resets_between_passes() {
        anchors_reset();
        anchors_push(0., 0.);
        for _ in 0..4096 {
            anchors_push(1., 0.);
        }
        assert_eq!(anchors_pop(0., 0., 0., 0.), 4096);
        assert_eq!(anchors_pop(0., 0., 0., 0.), 0);
        anchors_reset();
        anchors_push(3., 4.);
        assert_eq!(anchors_pop(0., 0., 1., f64::INFINITY), 0);
    }
}

#[cfg(feature = "rust-kernels")]
pub(crate) mod bridge;
