//! One instance per image task. Transfer only the raster and finished results.
//! Palette decoding, physical tool validation and project data remain in JS.
use std::cell::RefCell;
mod balance;
mod photo;
mod relief;

#[derive(Default)]
struct Raster {
    bytes: Vec<u8>,
    values: Vec<f64>,
    filtered: Vec<f32>,
    result: Vec<f64>,
    weights: Vec<f64>,
    limits: Vec<f64>,
    chunk: Vec<u8>,
}

thread_local! {
    static STATE: RefCell<Raster> = RefCell::new(Raster::default());
}
fn image<T>(f: impl FnOnce(&mut Raster) -> T) -> T {
    STATE.with(|s| f(&mut s.borrow_mut()))
}

const MAX: usize = 1025 * 1025;
fn dimensions(w: usize, h: usize) -> bool {
    (1..=1025).contains(&w) && (1..=1025).contains(&h)
}

#[no_mangle]
pub extern "C" fn image_alloc(kind: u32, n: usize) -> usize {
    image(|s| match kind {
        0 if n <= 6_400_000 => {
            s.bytes.resize(n, 0);
            s.bytes.as_mut_ptr() as usize
        }
        1 if n <= MAX => {
            s.values.resize(n, 0.);
            s.values.as_mut_ptr() as usize
        }
        4 if n <= 2052 => {
            s.weights.resize(n, 0.);
            s.weights.as_mut_ptr() as usize
        }
        _ => 0,
    })
}

#[no_mangle]
pub extern "C" fn image_buffer(kind: u32) -> usize {
    image(|s| match kind {
        0 => s.bytes.as_ptr() as usize,
        1 => s.values.as_ptr() as usize,
        2 => s.filtered.as_ptr() as usize,
        3 => s.result.as_ptr() as usize,
        4 => s.weights.as_ptr() as usize,
        5 => s.limits.as_ptr() as usize,
        6 => s.chunk.as_ptr() as usize,
        _ => 0,
    })
}
