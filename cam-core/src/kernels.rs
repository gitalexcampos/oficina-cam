//! Safe, owned access to the kernels that the JavaScript adapters drive.
//!
//! The adapters create one Wasm instance per calculation, so each of them has
//! private state. Here every value owns the state of one such instance. It is
//! placed in the thread-local slot only while one exported function runs, and
//! taken back before the call returns. Two values on the same thread cannot
//! see each other, and the exported function is the one Wasm also runs.
//!
//! `None` from a constructor is the null pointer or `false` of the exported
//! function: the JavaScript planner then runs its own computation or stops.
//! Sizes that the planner itself allocates are asserted, as the Wasm would
//! trap on them. A trap cannot unwind through `extern "C"`, so the assertions
//! come before the call.
use std::cell::RefCell;
use std::thread::LocalKey;

mod stock;
pub use crate::conventional::bridge::{ConventionalGrid, Probe, TransferGrid};
pub use crate::geometry::bridge::Projection;
pub use crate::link::bridge::LinkMotion;
pub use crate::parallel::bridge::{ReachIndex, ReachPatch, SupportGrid, SurfaceIndex};
pub use crate::planar::bridge::{AssemblyMesh, AssemblyShapes, PlanarIndex, Query, Sample};
pub use crate::pocket::bridge::PocketField;
pub use crate::rest::bridge::RestStock;
pub use crate::stock::Sweep;
pub use crate::vcarve::bridge::{Tangent, VCarve};
#[cfg(feature = "rust-xy")]
pub use crate::vcarve::drawing_length;
pub use crate::z_contour::bridge::ContourSections;
pub use stock::{CutCheck, CutStock, HybridTurn, HYBRID_TABLE};

/// The values of `cutterKernelParameters`, in its order.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Cutter {
    /// 0 flat, 1 ball, 2 tapered ball, 3 drill, 4 V-bit.
    pub kind: u32,
    pub radius: f64,
    pub tip: f64,
    pub tangent: f64,
    pub join_z: f64,
    pub slope: f64,
    pub drill_length: f64,
}

/// Run `f` with `own` in the slot. The guard takes it back even if `f` panics.
pub(crate) fn scoped<T: 'static, R>(
    slot: &'static LocalKey<RefCell<T>>,
    own: &mut T,
    f: impl FnOnce() -> R,
) -> R {
    struct Loaded<'a, T: 'static>(&'static LocalKey<RefCell<T>>, &'a mut T);
    impl<T> Loaded<'_, T> {
        fn swap(&mut self) {
            self.0.with_borrow_mut(|s| std::mem::swap(s, self.1));
        }
    }
    impl<T> Drop for Loaded<'_, T> {
        fn drop(&mut self) {
            self.swap();
        }
    }
    let mut loaded = Loaded(slot, own);
    loaded.swap();
    f()
}

#[cfg(test)]
mod tests {
    use super::*;

    thread_local! {
        static SLOT: RefCell<i32> = const { RefCell::new(7) };
    }

    #[test]
    fn state_returns_to_its_owner_after_a_call_and_after_a_panic() {
        let (mut a, mut b) = (1, 2);
        let add = || SLOT.with_borrow_mut(|v| *v += 10);
        scoped(&SLOT, &mut a, add);
        scoped(&SLOT, &mut b, add);
        scoped(&SLOT, &mut a, add);
        assert_eq!((a, b), (21, 12));
        let stopped = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            scoped(&SLOT, &mut a, || {
                add();
                panic!("stop");
            })
        }));
        assert!(stopped.is_err());
        assert_eq!(a, 31);
        SLOT.with_borrow(|v| assert_eq!(*v, 7));
    }
}
