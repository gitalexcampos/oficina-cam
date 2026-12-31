//! Local oracle adapter for the two independent XYZ sampling grids.
use oficina_parity::cam::{
    region_grid::{Band, Stage},
    whole_grid::{whole_grid, Quality, Samples},
};
fn tuple<const N: usize>(s: &str) -> [f64; N] {
    let mut fields = s.split(',');
    std::array::from_fn(|_| fields.next().unwrap().parse().unwrap())
}
fn encode(s: Samples) -> String {
    let [nx, ny] = s.cells;
    // JS array.join stringifies both signs of zero as "0".
    let [x, y] = s.origin_xy.map(|z| if z == 0. { 0. } else { z });
    let [dx, dy] = s.pitch;
    format!(
        "{nx}\t{ny}\t{x}\t{y}\t{dx}\t{dy}\t{}\t{}\t{}\t{}",
        nx * ny,
        s.requested_spacing,
        s.effective_spacing,
        s.sampling_limited
    )
}
pub(super) fn compare(v: &[&str]) -> String {
    let quality = match v[1] {
        "standard" => Quality::Standard,
        "detail" => Quality::Detail,
        "finish" => Quality::Finish,
        _ => return "invalid".into(),
    };
    let resolution = v[4].parse().unwrap();
    let mut stages = vec![];
    for s in v[5..].chunks_exact(4) {
        if !matches!(s[0], "flat" | "ball") {
            return "outside".into();
        }
        let section_width = s[1].parse().unwrap();
        let parallel_step = match s[2] {
            "parallel" => Some(s[3].parse().unwrap()),
            "face" | "rough" => None,
            _ => return "outside".into(),
        };
        stages.push(Stage {
            section_width,
            parallel_step,
            band: Band::None,
        });
    }
    let Ok(g) = whole_grid(tuple(v[2]), tuple(v[3]), quality, resolution, &stages) else {
        return "outside".into();
    };
    let display = g.display.map(encode).unwrap_or_else(|| "none".into());
    format!("{}\t{}\t{display}", g.max_axis_samples, encode(g.material))
}
