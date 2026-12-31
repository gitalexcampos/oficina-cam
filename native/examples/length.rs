//! Isolated differential-test adapter for tests/parity/length.mjs.
#[path = "../src/length.rs"]
mod length;

fn bits(n: f64) -> String {
    if n.is_nan() {
        return "NaN".into();
    }
    format!("{:016x}", n.to_bits())
}

fn compare(line: &str) -> String {
    let mut fields = line.splitn(3, '\t');
    let action = fields.next().unwrap();
    let unit = fields.next().unwrap();
    let raw = fields.next().unwrap();
    match action {
        "parse" => {
            let bytes = raw
                .as_bytes()
                .chunks_exact(2)
                .map(|pair| u8::from_str_radix(std::str::from_utf8(pair).unwrap(), 16).unwrap())
                .collect();
            let text = String::from_utf8(bytes).unwrap();
            bits(length::parse_length(&text, unit))
        }
        "format" => {
            let metric = f64::from_bits(u64::from_str_radix(raw, 16).unwrap());
            let display = bits(length::display_length(metric, unit));
            format!("{}\t{}", display, length::format_length(metric, unit))
        }
        _ => panic!("unexpected case"),
    }
}

#[cfg(not(target_arch = "wasm32"))]
fn main() {
    use std::io::{self, BufRead};
    for line in io::stdin().lock().lines() {
        println!("{}", compare(&line.unwrap()));
    }
}

// Test-only byte interface matching web_compare.rs, with no imports from the host.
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
            let result = super::compare(std::str::from_utf8(b).unwrap());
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
}
