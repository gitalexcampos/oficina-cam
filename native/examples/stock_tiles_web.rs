//! Import-free Wasm fixture adapter. Copy the output before submitting another grid.
mod stock_tiles_support;
use std::cell::RefCell;

thread_local! {
    static INPUT: RefCell<Vec<f64>> = const {RefCell::new(Vec::new())};
    static OUTPUT: RefCell<Vec<u8>> = const {RefCell::new(Vec::new())};
}

#[no_mangle]
pub extern "C" fn reserve(n: usize) -> *mut f64 {
    assert!((9..=1_100_008).contains(&n));
    INPUT.with_borrow_mut(|v| {
        v.resize(n, 0.);
        v.as_mut_ptr()
    })
}

#[no_mangle]
pub extern "C" fn start() -> usize {
    INPUT.with_borrow(|v| OUTPUT.set(stock_tiles_support::encode(v)));
    OUTPUT.with_borrow(|out| out.len())
}

#[no_mangle]
pub extern "C" fn bytes() -> *const u8 {
    OUTPUT.with_borrow(|out| out.as_ptr())
}
