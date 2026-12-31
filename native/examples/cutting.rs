//! Test-only native and WebAssembly adapters for tests/parity/cutting.mjs.
#[path = "../src/cam/cutting.rs"]
mod cutting;

use cutting::{sync_facing, CuttingEdit, CuttingFields};

fn compare(line: &str) -> String {
    let mut parts = line.split('\t');
    let tool = parts.next().unwrap();
    let edit = match parts.next().unwrap() {
        "refresh" => CuttingEdit::Refresh,
        "feed" => CuttingEdit::Feed,
        "rpm" => CuttingEdit::Rpm,
        "flutes" => CuttingEdit::Flutes,
        "tooth" => CuttingEdit::Tooth,
        "diameter" => CuttingEdit::Diameter,
        "vc" => CuttingEdit::Vc,
        _ => panic!("unexpected field"),
    };
    let mut next = || parts.next().unwrap().to_string();
    let mut fields = CuttingFields {
        feed: next(),
        rpm: next(),
        flutes: next(),
        tooth: next(),
        diameter: next(),
        vc: next(),
    };
    let valid = sync_facing(&mut fields, edit, tool);
    let f = fields;
    [
        valid.to_string(),
        f.feed,
        f.rpm,
        f.flutes,
        f.tooth,
        f.diameter,
        f.vc,
    ]
    .join("\t")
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
