//! Test adapter for the resolved F0 parameters. No machining output.
#[path = "../src/cam/face.rs"]
mod face;
#[path = "../src/cam/face_validation.rs"]
mod face_validation;

use face::{Axis, Pattern};
use face_validation::{validate_resolved_face, FaceRequest, FaceValidationError, FaceValue};
use std::fmt::Write;

fn number(s: &str) -> f64 {
    f64::from_bits(u64::from_str_radix(s, 16).unwrap())
}

fn compare(line: &str) -> String {
    let mut tokens = line.split_ascii_whitespace();
    let sweep = tokens.next().unwrap() == "sweep";
    let mode = tokens.next().unwrap();
    let single_mesh = tokens.next().unwrap() == "mesh";
    let fixture_count = tokens.next().unwrap().parse().unwrap();
    let size = std::array::from_fn(|_| number(tokens.next().unwrap()));
    let parameters = tokens
        .map(|pair| {
            let (key, v) = pair.split_once('=').unwrap();
            let value = match v {
                "[]" => FaceValue::EmptyList,
                "true" => FaceValue::Bool(true),
                "false" => FaceValue::Bool(false),
                _ if v.starts_with(':') => FaceValue::Text(&v[1..]),
                _ => FaceValue::Number(number(v)),
            };
            (key, value)
        })
        .collect::<Vec<_>>();
    let r = FaceRequest {
        mode,
        single_mesh,
        fixture_count,
        size,
        parameters: &parameters,
    };
    let f = match validate_resolved_face(&r) {
        Ok(input) => input,
        Err(FaceValidationError::Rejected(why)) => return format!("error {why}"),
        Err(FaceValidationError::Unsupported) => return "unsupported".to_owned(),
    };
    let mut out = String::from("ok");
    let mut add = |v: f64| write!(&mut out, " {:016x}", v.to_bits()).unwrap();
    for value in [
        f.size_xy[0],
        f.size_xy[1],
        f.stock_margin[0],
        f.stock_margin[1],
        f.face_margin[0],
        f.face_margin[1],
        f.top,
        f.origin_z,
        f.bottom_limit,
        f.safe,
        f.diameter,
        f.step,
        f.extension,
        (f.direction == Axis::Y) as u8 as f64,
        (f.origin_axis_x == Axis::Y) as u8 as f64,
        (f.pattern == Pattern::Oneway) as u8 as f64,
    ] {
        add(value);
    }
    if let Some(extra) = f.extra {
        add(extra.count);
        add(extra.depth);
        add(extra.flute);
    }
    if sweep {
        let result = face::generate_flat_stock_face(&f).unwrap();
        add(result.passes.top);
        add(result.passes.target);
        add(result.lanes as f64);
        add(result.cut_passes as f64);
        add(result.paths.len() as f64);
        for path in result.paths {
            add(path.len() as f64);
            for point in path {
                for v in point {
                    add(v);
                }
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
