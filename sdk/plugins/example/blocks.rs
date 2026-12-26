//! One private instance per 64 KiB block. Flag 0 is literal. Flag 1 is
//! followed by (nonzero count, byte) pairs. No files, clocks or imports.
use std::ptr::addr_of_mut;

const BLOCK: usize = 65536;
static mut INPUT: [u8; BLOCK + 1] = [0; BLOCK + 1];
static mut OUTPUT: [u8; BLOCK + 1] = [0; BLOCK + 1];
static mut LENGTH: usize = 0;

#[no_mangle]
pub extern "C" fn helper_abi() -> i32 { 1 }
#[no_mangle]
pub extern "C" fn alloc(n: usize) -> usize {
    if n == 0 || n > BLOCK + 1 { return 0; }
    addr_of_mut!(INPUT) as usize
}
#[no_mangle]
pub extern "C" fn result_ptr() -> usize { addr_of_mut!(OUTPUT) as usize }
#[no_mangle]
pub extern "C" fn result_len() -> usize { unsafe { LENGTH } }

#[no_mangle]
pub extern "C" fn pack(p: usize, n: usize) -> i32 {
    if n > BLOCK || p == 0 || p != alloc(n) { return 1; }
    unsafe {
        OUTPUT[0] = 1;
        let (mut i, mut j) = (0, 1);
        while i < n {
            if j + 2 > n {
                OUTPUT[0] = 0;
                OUTPUT[1..=n].copy_from_slice(&INPUT[..n]);
                LENGTH = n + 1;
                return 0;
            }
            let b = INPUT[i];
            let mut count = 1;
            while count < 255 && i + count < n && INPUT[i + count] == b { count += 1; }
            OUTPUT[j] = count as u8;
            OUTPUT[j + 1] = b;
            i += count;
            j += 2;
        }
        LENGTH = j;
    }
    0
}

#[no_mangle]
pub extern "C" fn unpack(p: usize, n: usize) -> i32 {
    if n < 2 || p == 0 || p != alloc(n) { return 1; }
    unsafe {
        if INPUT[0] == 0 {
            OUTPUT[..n-1].copy_from_slice(&INPUT[1..n]);
            LENGTH = n - 1;
        } else {
            if INPUT[0] != 1 || n % 2 == 0 { return 1; }
            let mut j = 0;
            for i in (1..n).step_by(2) {
                let next = j + INPUT[i] as usize;
                if next == j || next > BLOCK { return 1; }
                OUTPUT[j..next].fill(INPUT[i+1]);
                j = next;
            }
            LENGTH = j;
        }
    }
    0
}
