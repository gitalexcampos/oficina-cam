//! Standalone planner or hybrid radius compensation helper for SDK 1.
use std::ptr::{addr_of_mut, read_unaligned, write_unaligned};

static mut INPUT: [u8; 256] = [0; 256];
static mut OUTPUT: [u8; 320] = [0; 320];
static mut LENGTH: u32 = 0;

#[no_mangle]
pub extern "C" fn alloc(len: u32) -> u32 {
    if !(52..=256).contains(&len) { return 0; }
    addr_of_mut!(INPUT) as u32
}
#[no_mangle]
pub extern "C" fn result_len() -> u32 { unsafe { LENGTH } }
#[no_mangle]
pub extern "C" fn result_ptr() -> u32 { addr_of_mut!(OUTPUT) as u32 }

fn number(i: usize) -> f64 {
    let ptr = addr_of_mut!(INPUT) as *const u8;
    unsafe { read_unaligned(ptr.add(4 + 8 * i).cast::<f64>()) }
}
fn put<T>(at: &mut usize, value: T) {
    let out = addr_of_mut!(OUTPUT) as *mut u8;
    unsafe { write_unaligned(out.add(*at).cast::<T>(), value); }
    *at += std::mem::size_of::<T>();
}
fn point(at: &mut usize, x: f64, y: f64, z: f64) {
    for value in [x, y, z] { put(at, value); }
}
fn calculate(ptr: u32, len: u32) -> u32 {
    if ptr != addr_of_mut!(INPUT) as u32 || len < 52 { return 1; }
    let arc = number(5);
    let count = if cfg!(planner) { 2 } else if arc > 0. { 7 } else { 8 };
    if len != 4 + 24 * count || unsafe { read_unaligned(ptr as *const u32) } != count { return 1; }
    let mut at = 0;
    let radius = number(1) / 2.;
    if arc > 0. {
        put(&mut at, 1u32);
        put(&mut at, 5u32);
        for (i, sign) in [-1., 0., 1., 0., -1.].iter().enumerate() {
            let (x, y) = if cfg!(planner) { (sign * number(0) / 2., arc * i as f64 / 4.) }
                         else { (number(6 + 3*i), number(7 + 3*i)) };
            let centre = if x == 0. { 0. } else { x - sign * radius };
            point(&mut at, (centre * 1000.).round() / 1000., y, number(2));
        }
    } else {
        put(&mut at, 6u32);
        for i in 0..6 {
            let extent = if cfg!(planner) { number(0) / 2. - i as f64 } else { number(6 + 3*i) };
            let x = ((extent - radius) * 1000.).round() / 1000.;
            put(&mut at, 2u32);
            point(&mut at, -x, 0., number(2));
            point(&mut at, x, 0., number(2));
        }
    }
    unsafe { LENGTH = at as u32; }
    0
}

#[cfg(planner)]
#[no_mangle]
pub extern "C" fn planner_abi() -> u32 { 1 }
#[cfg(planner)]
#[no_mangle]
pub extern "C" fn plan(ptr: u32, len: u32) -> u32 { calculate(ptr, len) }
#[cfg(not(planner))]
#[no_mangle]
pub extern "C" fn helper_abi() -> u32 { 1 }
#[cfg(not(planner))]
#[no_mangle]
pub extern "C" fn inset(ptr: u32, len: u32) -> u32 { calculate(ptr, len) }
