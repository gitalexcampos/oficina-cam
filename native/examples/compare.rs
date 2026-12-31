//! Native test adapter, used only by tests/parity/native.mjs.
mod support;

use std::io::{self, BufRead};

fn main() {
    for line in io::stdin().lock().lines() {
        println!("{}", support::compare(&line.unwrap()));
    }
}
