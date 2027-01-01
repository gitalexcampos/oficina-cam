//! Scalar audit of the default mach3ArcSamples subdivision in arc-motion.js.
//! Only radial displacements and total angles. No origin, points or admission.
use oficina_project_probe::machining::indexed_hypot;

fn measure([dx, dy, sweep]: [f64; 3]) -> Option<(f64, usize)> {
    let radius = indexed_hypot(dx, dy);
    if !(0.05..=1e6).contains(&radius) || !(0. < sweep && sweep <= std::f64::consts::PI + 1e-8) {
        return None;
    }
    let step = 2. * (1. - 0.001 / radius).clamp(-1., 1.).acos();
    Some((radius, (sweep / step.max(1e-6)).ceil().max(2.) as usize))
}

pub fn inspect(raw: &str) -> String {
    let rows: Option<Vec<[f64; 3]>> = serde_json::from_str(raw).ok();
    let result = rows.and_then(|rows| rows.into_iter().map(measure).collect::<Option<Vec<_>>>());
    serde_json::to_string(&result).unwrap()
}

#[cfg(not(target_arch = "wasm32"))]
fn main() {
    use std::io::{stdin, BufRead};
    for row in stdin().lock().lines() {
        println!("{}", inspect(&row.unwrap()));
    }
}
