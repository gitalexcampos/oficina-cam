//! One resolved input per line, with no expected output or project write access.
#[cfg(feature = "host")]
fn main() {
    use oficina_project_probe::machining;
    use serde_json::json;
    use std::io::{stdin, BufRead};
    for line in stdin().lock().lines() {
        let input = serde_json::from_str(&line.unwrap()).unwrap();
        let output = match machining::compare(input, || false) {
            Ok(v) => json!({"expected":v}),
            Err(e) => json!({"error":e}),
        };
        println!("{output}");
    }
}
#[cfg(not(feature = "host"))]
fn main() {}
