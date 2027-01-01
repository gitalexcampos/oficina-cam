//! Disposable verification inputs only. No worker, saving or motion output.
use oficina_project_probe::machining::{read_input, review_rings, review_surface};

pub fn inspect(line: &str) -> String {
    if line.len() > 4 * 1024 * 1024 {
        return "null".into();
    }
    let result = read_input(line.as_bytes()).and_then(|input| {
        if input["probe"] == "editor" {
            review_surface(&input, &|| false)
        } else {
            review_rings(&input, &|| false)
        }
    });
    result.map_or_else(|_| "null".to_owned(), |v| v.to_string())
}

#[cfg(not(target_arch = "wasm32"))]
fn main() {
    use std::io::{stdin, BufRead};
    for line in stdin().lock().lines() {
        println!("{}", inspect(&line.unwrap()));
    }
}
