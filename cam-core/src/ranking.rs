//! Rank a single proposed step length. The caller keeps its original snap,
//! trigonometric tables and turn order. Only the live stock may answer the
//! probes; cached orderings never certify a cut.
use crate::with;
use std::cell::RefCell;

const MAX_TURNS: usize = 20;
type Buffer = [f64; MAX_TURNS * 4];
thread_local! {
    static BATCH: RefCell<Buffer> = const { RefCell::new([0.; MAX_TURNS * 4]) };
}

#[no_mangle]
pub extern "C" fn wave_rank_ptr() -> *mut f64 {
    BATCH.with_borrow_mut(|b| b.as_mut_ptr())
}

// Input tuples: snapped x, snapped y, direction index, absolute turn.
// Overwrite the start of the same buffer with ranked direction indices.
#[no_mangle]
pub extern "C" fn wave_rank(
    x: f64,
    y: f64,
    limit: f64,
    long: bool,
    best_first: bool,
    count: usize,
) -> usize {
    BATCH.with_borrow_mut(|batch| {
        assert!(count <= MAX_TURNS);
        let mut scores = [0.; MAX_TURNS];
        let mut n = 0;
        let penalty = if best_first { 1.1 } else { 3.6 };
        with(|k| {
            for i in 0..count {
                // Each input is read before its slot can be reused for output.
                let base = i * 4;
                let bearing = batch[base + 2];
                let bite = k.estimate(x, y, batch[base], batch[base + 1], bearing as usize, limit);
                if bite <= 0. || (long && bite < limit * 0.6) {
                    continue;
                }
                let score = bite.min(limit * 0.91) - batch[base + 3] * penalty;
                // A strict comparison preserves the original turn order on ties.
                let mut at = n;
                while at > 0 && score > scores[at - 1] {
                    scores[at] = scores[at - 1];
                    batch[at] = batch[at - 1];
                    at -= 1;
                }
                scores[at] = score;
                batch[at] = bearing;
                n += 1;
            }
        });
        n
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn descending_scores_keep_equal_turns_in_input_order() {
        assert!(crate::stock_init(2., 0., 0., 12., 12.));
        // The initial zero offsets make every probe inside the blank equal.
        BATCH.with_borrow_mut(|b| {
            for (i, turn) in [3., 1., 2., 1., 0., 3.].iter().enumerate() {
                b[4 * i..4 * i + 4].copy_from_slice(&[3., 3., i as f64, *turn]);
            }
        });
        assert_eq!(wave_rank(2., 2., 180., false, false, 6), 6);
        BATCH.with_borrow(|b| assert_eq!(&b[..6], &[4., 1., 3., 2., 0., 5.]));
        assert_eq!(wave_rank(2., 2., 180., true, true, 0), 0);
    }
}

#[cfg(feature = "rust-kernels")]
pub(crate) mod bridge;
