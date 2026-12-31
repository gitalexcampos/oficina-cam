//! Pure Wasm counterpart of resume_frames. Copy the returned four
//! frames before the next call. No browser, filesystem or device bindings.
mod resume_support;
use resume_support::INPUT;
use std::cell::RefCell;

thread_local! {
    static DATA: RefCell<[f64; INPUT]> = const { RefCell::new([0.; INPUT]) };
    static FRAMES: RefCell<Vec<f64>> = const { RefCell::new(Vec::new()) };
}

#[no_mangle]
pub extern "C" fn reserve(n: usize) -> *mut f64 {
    assert_eq!(n, INPUT);
    DATA.with_borrow_mut(|v| v.as_mut_ptr())
}

#[no_mangle]
pub extern "C" fn run() -> *const f64 {
    DATA.with_borrow(|data| FRAMES.set(resume_support::replay(data)));
    FRAMES.with_borrow(|frames| frames.as_ptr())
}
