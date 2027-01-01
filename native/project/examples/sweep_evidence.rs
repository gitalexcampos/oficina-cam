//! Replay individual queries against the existing public reader. The output
//! contains scalar measurements only. No toolpath construction or admission.
use oficina_parity::SweepReader;
use serde_json::Value;

type Point = [f64; 3];

fn measurements(raw: &str) -> Option<Vec<f64>> {
    let input: Value = serde_json::from_str(raw).ok()?;
    let triangles: Vec<[Point; 3]> = serde_json::from_value(input["facets"].clone()).ok()?;
    let ball = match input["kind"].as_u64()? {
        0 => false,
        1 => true,
        _ => return None,
    };
    // These fixtures fit a single leaf. Only the original order is admissible.
    if triangles.len() != 6 {
        return None;
    }
    let reader = SweepReader::new(
        &triangles,
        (0..6).collect(),
        ball,
        input["radius"].as_f64()?,
        input["base"].as_f64()?,
        input["guard"].as_f64()?,
    )?;
    let segments: Vec<[Point; 2]> = serde_json::from_value(input["segments"].clone()).ok()?;
    segments
        .into_iter()
        .map(|[a, b]| reader.violation(a, b).map(|v| v.0))
        .collect()
}

pub fn inspect(line: &str) -> String {
    serde_json::to_string(&measurements(line)).unwrap()
}

#[cfg(not(target_arch = "wasm32"))]
fn main() {
    use std::io::{stdin, BufRead};
    for line in stdin().lock().lines() {
        println!("{}", inspect(&line.unwrap()));
    }
}
