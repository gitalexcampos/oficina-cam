//! Standalone differential adapter for tests/parity/face.mjs.
#[path = "../src/cam/face.rs"]
mod face;

use face::{generate_flat_stock_face, Axis, ExtraPasses, FlatStockFace, Pattern};
use std::fmt::Write;

fn compare(line: &str) -> String {
    let mut fields = line.split_ascii_whitespace();
    let mut number = || {
        let bits = u64::from_str_radix(fields.next().unwrap(), 16).unwrap();
        f64::from_bits(bits)
    };
    let axis = |value: f64| if value == 0.0 { Axis::X } else { Axis::Y };
    let input = FlatStockFace {
        size_xy: [number(), number()],
        stock_margin: [number(), number()],
        face_margin: [number(), number()],
        top: number(),
        origin_z: number(),
        bottom_limit: number(),
        safe: number(),
        direction: axis(number()),
        origin_axis_x: axis(number()),
        diameter: number(),
        step: number(),
        extension: number(),
        pattern: if number() == 0.0 {
            Pattern::Zigzag
        } else {
            Pattern::Oneway
        },
        extra: (number() == 1.0).then(|| ExtraPasses {
            count: number(),
            depth: number(),
            flute: number(),
        }),
    };
    assert!(fields.next().is_none());
    let sweep = match generate_flat_stock_face(&input) {
        Ok(sweep) => sweep,
        Err(message) => return format!("error {message}"),
    };
    let p = sweep.passes;
    let mut out = String::new();
    let mut append = |v: f64| write!(&mut out, "{:016x}", v.to_bits()).unwrap();
    for v in [
        p.top,
        p.target,
        p.levels.len() as f64,
        p.extra_passes as f64,
        p.stepdown,
        p.removed,
        p.margin[0],
        p.margin[1],
        p.rounding_lift,
        sweep.offset,
        sweep.lanes as f64,
        sweep.cut_passes as f64,
        sweep.extension,
    ] {
        append(v);
    }
    for z in p.levels {
        append(z);
    }
    append(sweep.paths.len() as f64);
    for path in sweep.paths {
        append(path.len() as f64);
        for point in path {
            for v in point {
                append(v);
            }
        }
    }
    out
}

#[cfg(not(target_arch = "wasm32"))]
fn main() {
    use std::io::{self, BufRead, Write};
    let mut output = io::BufWriter::new(io::stdout().lock());
    for line in io::stdin().lock().lines() {
        writeln!(output, "{}", compare(&line.unwrap())).unwrap();
    }
}

#[cfg(target_arch = "wasm32")]
mod wasm {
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
            let text = std::str::from_utf8(b).unwrap();
            *b = super::compare(text).into_bytes();
            b.len()
        })
    }

    #[no_mangle]
    pub extern "C" fn output_ptr() -> *const u8 {
        BUFFER.with_borrow(|b| b.as_ptr())
    }

    #[no_mangle]
    pub extern "C" fn reset_case() {
        BUFFER.with_borrow_mut(Vec::clear);
    }
}
