//! Binary test transport for the exact f64 reference and interleaved f32 outputs.
// Standalone test-only cdylib. Only these three distinct test symbols are exported.
#[path = "../src/render/display_mesh.rs"]
mod display_mesh;
use display_mesh::{model_reach_flags, model_renderer_mesh, Reach};

fn evaluate(data: &[f64]) -> Vec<u8> {
    let mut result = Vec::new();
    let n = data[1] as usize;
    let triangles: Vec<[f64; 9]> = data[2..2 + n * 9]
        .chunks_exact(9)
        .map(|v| v.try_into().unwrap())
        .collect();
    let mesh = match model_renderer_mesh(&triangles, data[0]) {
        Ok(mesh) => mesh,
        Err(e) => return e.as_bytes().to_vec(),
    };
    for v in mesh.min.into_iter().chain(mesh.max) {
        result.extend(v.to_le_bytes());
    }
    for v in mesh.vertices.into_iter().flatten() {
        result.extend(v.to_le_bytes());
    }
    for scenario in [
        None,
        Some(&[Reach::Reachable, Reach::Unreachable, Reach::Unknown][..]),
    ] {
        let flags = model_reach_flags(n, &[0, 2, n], &[0, 1], scenario);
        for v in flags {
            result.extend(v.to_le_bytes());
        }
    }
    result
}

#[cfg(not(target_arch = "wasm32"))]
fn main() {
    use std::io::{Read, Write};
    let mut raw = vec![];
    std::io::stdin().read_to_end(&mut raw).unwrap();
    let data: Vec<_> = raw
        .chunks_exact(8)
        .map(|b| f64::from_le_bytes(b.try_into().unwrap()))
        .collect();
    std::io::stdout().write_all(&evaluate(&data)).unwrap();
}

#[cfg(target_arch = "wasm32")]
mod web {
    use std::cell::RefCell;
    thread_local! {
        static INPUT: RefCell<Vec<f64>> = const { RefCell::new(Vec::new()) };
        static OUTPUT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
    }
    #[unsafe(no_mangle)]
    pub extern "C" fn reserve(len: usize) -> *const f64 {
        INPUT.with_borrow_mut(|v| {
            v.resize(len, 0.);
            v.as_ptr()
        })
    }
    #[unsafe(no_mangle)]
    pub extern "C" fn run() -> usize {
        let result = INPUT.with_borrow(|v| super::evaluate(v));
        OUTPUT.with_borrow_mut(|v| {
            *v = result;
            v.len()
        })
    }
    #[unsafe(no_mangle)]
    pub extern "C" fn data() -> *const u8 {
        OUTPUT.with_borrow(|v| v.as_ptr())
    }
}
