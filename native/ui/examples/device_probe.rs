//! SpaceMouse input tests. Only a simulated driver.
#[allow(dead_code)]
mod device_support;
use std::io::{stdin, BufRead};
fn main() {
    for line in stdin().lock().lines() {
        let input = line.unwrap();
        println!("{}", device_support::replay(input.as_bytes()).unwrap());
    }
}
