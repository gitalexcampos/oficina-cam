//! WebAssembly test adapter. Input is the same local TSV as the native test.
//! No host imports, permissions, product API or production web entry point.
mod support;
use std::cell::RefCell;

thread_local! {
    static BUFFER: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
}

#[no_mangle]
pub extern "C" fn append_byte(value: u8) {
    BUFFER.with_borrow_mut(|b| b.push(value));
}

#[no_mangle]
pub extern "C" fn compare_case() -> usize {
    BUFFER.with_borrow_mut(|b| {
        let result = support::compare(std::str::from_utf8(b).unwrap());
        *b = result.into_bytes();
        b.len()
    })
}

#[no_mangle]
pub extern "C" fn read_byte(index: usize) -> u8 {
    BUFFER.with_borrow(|b| b[index])
}

#[no_mangle]
pub extern "C" fn reset_case() {
    BUFFER.with_borrow_mut(Vec::clear);
}
