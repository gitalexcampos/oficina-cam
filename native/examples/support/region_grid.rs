//! Local differential protocol for resolved region sampling inputs.
use oficina_parity::cam::assembly_region::Region;
use oficina_parity::cam::region_grid::{detail_grid, Band, Stage, MAX_AXIS};

fn numbers<const N: usize>(s: &str) -> [f64; N] {
    let mut items = s.split(',');
    std::array::from_fn(|_| items.next().unwrap().parse().unwrap())
}

pub(super) fn compare(v: &[&str]) -> String {
    let region = Region {
        id: v[1],
        bounds: numbers(v[2]),
    };
    let stages: Vec<_> = v[5..]
        .chunks_exact(4)
        .map(|s| {
            let lip = s[3].parse().unwrap();
            Stage {
                section_width: s[0].parse().unwrap(),
                parallel_step: (s[1] != "-").then(|| s[1].parse().unwrap()),
                band: match s[2] {
                    "normal" => Band::None,
                    "undercut" => Band::Undercut { lip },
                    "barrel" => Band::Barrel { lip },
                    _ => panic!("unknown fixture band"),
                },
            }
        })
        .collect();
    let Ok(g) = detail_grid(numbers(v[3]), numbers(v[4]), &region, &stages) else {
        return "invalid".into();
    };
    let [nx, ny] = g.cells;
    let [x, y] = g.origin_xy;
    let [dx, dy] = g.pitch;
    format!(
        "{nx}\t{ny}\t{x}\t{y}\t{dx}\t{dy}\t{}\t{MAX_AXIS}\t{}\t{}\t{}\t{}\t{}",
        nx * ny,
        g.requested_spacing,
        g.effective_spacing,
        g.sampling_limited,
        g.undercut,
        g.barrel_bands
    )
}
