//! Camera inputs only. The host supplies synthetic motion, never an SDK.
#[allow(dead_code)]
mod camera_support;
use std::io::{stdin, BufRead};
fn main() {
    for line in stdin().lock().lines() {
        let input = line.unwrap();
        println!("{}", camera_support::replay(input.as_bytes()).unwrap());
    }
}
