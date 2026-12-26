//! Compile with --cfg planner for a standalone action or without it for helpers.
use std::ptr::addr_of_mut;

// One call per fresh instance. Leave four bytes for the number of paths.
static mut BLOCK: [u8; 4100] = [0; 4100];
static mut LENGTH: u32 = 0;

#[no_mangle]
pub extern "C" fn alloc(len: u32) -> u32 {
    if len == 0 || len > 4096 { return 0; }
    addr_of_mut!(BLOCK) as u32 + 4
}

#[no_mangle]
pub extern "C" fn result_len() -> u32 { unsafe { LENGTH } }
#[no_mangle]
pub extern "C" fn result_ptr() -> u32 { addr_of_mut!(BLOCK) as u32 }

#[cfg(planner)]
#[no_mangle]
pub extern "C" fn planner_abi() -> u32 { 1 }

#[cfg(planner)]
#[no_mangle]
pub extern "C" fn plan(ptr: u32, len: u32) -> u32 {
    #[cfg(probe)]
    {
        let _ = (ptr, len);
        loop { core::hint::spin_loop(); }
    }
    #[cfg(not(probe))]
    {
        if len < 52 || ptr != alloc(len) || ptr == 0 { return 1; }
        unsafe {
            BLOCK[0] = 1;
            LENGTH = len + 4;
        }
        0
    }
}

#[cfg(not(planner))]
#[no_mangle]
pub extern "C" fn helper_abi() -> u32 { 1 }

#[cfg(not(planner))]
#[no_mangle]
pub extern "C" fn distances(ptr: u32, len: u32) -> u32 {
    if len != 20 || ptr != alloc(len) { return 1; }
    unsafe {
        let a = (ptr as *const u8).add(4).cast::<f64>().read_unaligned();
        let b = (ptr as *const u8).add(12).cast::<f64>().read_unaligned();
        let scale = a.abs().max(b.abs());
        let root = if scale == 0.0 { 0.0 } else {
            let x = a / scale;
            let y = b / scale;
            scale * (x * x + y * y).sqrt()
        };
        BLOCK[0] = 1;
        (result_ptr() as *mut u8).add(4).cast::<f64>().write_unaligned(root);
        LENGTH = 12;
    }
    0
}

#[cfg(board)]
#[no_mangle]
pub extern "C" fn rectangle(ptr: u32, len: u32) -> u32 {
    if len != 20 || ptr != alloc(len) { return 1; }
    unsafe {
        let width = (ptr as *const u8).add(4).cast::<f64>().read_unaligned();
        let height = (ptr as *const u8).add(12).cast::<f64>().read_unaligned();
        if width <= 0.0 || height <= 0.0 { return 1; }
        BLOCK[0] = 1;
        (result_ptr() as *mut u8).add(4).cast::<f64>().write_unaligned(2.0 * (width + height));
        LENGTH = 12;
    }
    0
}

#[cfg(not(any(planner, board)))]
#[no_mangle]
pub extern "C" fn trace(ptr: u32, len: u32) -> u32 {
    if len < 52 || ptr != alloc(len) || ptr == 0 { return 1; }
    unsafe {
        BLOCK[0] = 1;
        LENGTH = len + 4;
    }
    0
}
