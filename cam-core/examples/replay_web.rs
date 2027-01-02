//! The same replay inside WebAssembly, without bindings.
#[path = "replay.rs"]
mod replay;
use std::cell::RefCell;

thread_local! {
    static TEXT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
}

/// Room for a trace. `replay_run` reads it in the same buffer.
#[no_mangle]
pub extern "C" fn replay_buffer(size: usize) -> *mut u8 {
    TEXT.with_borrow_mut(|t| {
        t.clear();
        t.resize(size, 0);
        t.as_mut_ptr()
    })
}

/// Negative length of the difference, or length of the summary. Without a
/// trace, the summary is the one of the edge lengths.
#[no_mangle]
pub extern "C" fn replay_run() -> i32 {
    let trace = TEXT.take();
    let result = if trace.is_empty() {
        Ok(replay::lengths())
    } else {
        replay::replay(&trace)
    };
    let sign = if result.is_ok() { 1 } else { -1 };
    let text = result.unwrap_or_else(|e| e).into_bytes();
    let size = text.len() as i32;
    TEXT.set(text);
    sign * size
}

#[no_mangle]
pub extern "C" fn replay_text() -> *const u8 {
    TEXT.with_borrow(|t| t.as_ptr())
}
