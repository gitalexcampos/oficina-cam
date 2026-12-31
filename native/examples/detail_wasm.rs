//! Local Wasm probe, no imports. Host copies the borrowed arrays immediately.
mod detail_support;
use detail_support::Probe;
use std::cell::RefCell;

thread_local! {
    static INPUT: RefCell<Vec<f64>> = const {RefCell::new(Vec::new())};
    static PROBE: RefCell<Option<Probe>> = const {RefCell::new(None)};
}

#[no_mangle]
pub extern "C" fn reserve(n: usize) -> *mut f64 {
    assert!((20..=810_020).contains(&n));
    INPUT.with_borrow_mut(|v| {
        v.resize(n, 0.);
        v.as_mut_ptr()
    })
}

#[no_mangle]
pub extern "C" fn start() {
    INPUT.with_borrow(|v| PROBE.set(Some(Probe::new(v))));
}

#[no_mangle]
pub extern "C" fn step() {
    INPUT.with_borrow(|v| PROBE.with_borrow_mut(|p| p.as_mut().unwrap().apply(&v[..8])));
}

#[no_mangle]
pub extern "C" fn metadata() -> *const f64 {
    PROBE.with_borrow(|p| p.as_ref().unwrap().meta.as_ptr())
}

#[no_mangle]
pub extern "C" fn heights() -> *const f64 {
    PROBE.with_borrow(|p| p.as_ref().unwrap().stock.material().heights().as_ptr())
}

#[no_mangle]
pub extern "C" fn cells() -> usize {
    PROBE.with_borrow(|p| p.as_ref().unwrap().stock.material().heights().len())
}
