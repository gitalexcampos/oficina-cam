//! Read-only P24 experiment on two closed, sampled circles from the oracle.
//! A point pair or a strict inclusion can witness a failure. Absence of a
//! witness is inconclusive. Never produces a path, clearance or permission.
use serde_json::{json, Value};

type Point = [i128; 2];
type Ring = Vec<Point>;
type Samples = [[Vec<[f64; 2]>; 2]; 2];
const SCALE: i128 = 1 << 52;

fn ring(input: &[[f64; 2]]) -> Option<Ring> {
    if !(49..=256).contains(&input.len()) || input.first() != input.last() {
        return None;
    }
    input
        .iter()
        .map(|p| {
            // In this range the conversion is exact. Doubled coordinates and
            // differences stay below 2^60, so even cross products fit i128.
            p.iter()
                .all(|v| (1.0..=64.0).contains(v))
                .then(|| p.map(|v| (v * SCALE as f64) as i128))
        })
        .collect()
}

fn point(edge: &[Point], middle: bool) -> Point {
    let b = edge[usize::from(middle)];
    [edge[0][0] + b[0], edge[0][1] + b[1]]
}

fn inside(p: Point, vertices: &[Point]) -> bool {
    // The harness requires CCW convex sampled circles. Every edge must put
    // the point strictly in its left half plane.
    vertices.windows(2).all(|edge| {
        let [x, y] = edge[0];
        (edge[1][0] - x) * (p[1] - y) > (edge[1][1] - y) * (p[0] - x)
    })
}

fn witness(rows: &Samples) -> Option<Value> {
    let clearance = 1.0015_f64;
    let bound = (clearance * SCALE as f64) as i128 * 2;
    for owner in 0..2 {
        let sample = ring(&rows[0][owner])?;
        let neighbor = ring(&rows[1][1 - owner])?;
        for (i, a) in sample.windows(2).enumerate() {
            if inside(a[0], &neighbor) {
                return Some(json!({"kind":"inside","owner":owner,"edge":i}));
            }
        }
        for mid in [false, true] {
            for (i, a) in sample.windows(2).enumerate() {
                let [x, y] = point(a, mid);
                for (j, b) in neighbor.windows(2).enumerate() {
                    let [u, v] = point(b, false);
                    let q = (x - u) * (x - u) + (y - v) * (y - v);
                    if q < bound * bound {
                        return Some(
                            json!({"kind":"pair","owner":owner,"edge":i,"mid":mid,"vertex":j}),
                        );
                    }
                }
            }
        }
    }
    None
}

pub fn inspect(line: &str) -> String {
    let result = serde_json::from_str::<Samples>(line)
        .ok()
        .and_then(|r| witness(&r));
    result
        .unwrap_or_else(|| json!({"kind":"inconclusive"}))
        .to_string()
}

#[cfg(not(target_arch = "wasm32"))]
fn main() {
    use std::io::{stdin, BufRead};
    for line in stdin().lock().lines() {
        println!("{}", inspect(&line.unwrap()));
    }
}
