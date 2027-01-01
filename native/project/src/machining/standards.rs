//! Original thread and screw sizes shared by the editor and existing checks.
//! Pilot diameters are suggestions. They never confirm a prepared blank.
pub(super) const SCREWS: [&str; 7] = ["M3", "M4", "M5", "M6", "M8", "M10", "M12"];
pub(super) fn screw(key: &str) -> Option<[f64; 5]> {
    Some(match key {
        "M3" => [3.4, 7., 6., 3.4, 7.],
        "M4" => [4.5, 9.2, 8., 4.6, 9.],
        "M5" => [5.5, 11.5, 10., 5.7, 10.],
        "M6" => [6.6, 13.7, 11., 6.8, 12.],
        "M8" => [9., 18.3, 15., 9., 16.],
        "M10" => [11., 22.7, 18., 11., 20.],
        "M12" => [13.5, 27.2, 20., 13., 24.],
        _ => return None,
    })
}

pub(super) struct Thread {
    pub key: String,
    pub diameter: f64,
    pub pitch: f64,
    pub pilot: f64,
    // Preserve the prior validation expression. Fractional presets on the
    // form use the original numerator and denominator from thread-standards.js.
    pub checked_diameter: f64,
}

fn metric(rows: &[(u32, f64, f64)]) -> Vec<Thread> {
    rows.iter()
        .map(|&(d, pitch, pilot)| Thread {
            key: format!("M{d}x{pitch}"),
            diameter: d as f64,
            checked_diameter: d as f64,
            pitch,
            pilot,
        })
        .collect()
}

fn inch(rows: &[(u32, f64); 20]) -> Vec<Thread> {
    let names = [
        "#0", "#1", "#2", "#3", "#4", "#5", "#6", "#8", "#10", "#12", "1/4", "5/16", "3/8", "7/16",
        "1/2", "9/16", "5/8", "3/4", "7/8", "1",
    ];
    let sizes = [
        60., 73., 86., 99., 112., 125., 138., 164., 190., 216., 250., 312.5, 375., 437.5, 500.,
        562.5, 625., 750., 875., 1000.,
    ];
    rows.iter()
        .enumerate()
        .filter_map(|(i, &(tpi, pilot))| {
            if tpi == 0 {
                return None;
            }
            let name = names[i];
            let checked_diameter = sizes[i] * 25.4 / 1000.;
            let diameter = if let Some((a, b)) = name.split_once('/') {
                25.4 * a.parse::<f64>().unwrap() / b.parse::<f64>().unwrap()
            } else {
                checked_diameter
            };
            Some(Thread {
                key: format!("{name}-{tpi}"),
                diameter,
                checked_diameter,
                pitch: 25.4 / tpi as f64,
                pilot,
            })
        })
        .collect()
}
pub(super) fn threads(key: &str) -> Vec<Thread> {
    match key {
        "iso" => metric(&[
            (3, 0.5, 2.5),
            (4, 0.7, 3.3),
            (5, 0.8, 4.2),
            (6, 1., 5.),
            (8, 1.25, 6.8),
            (10, 1.5, 8.5),
            (12, 1.75, 10.2),
            (14, 2., 12.),
            (16, 2., 14.),
            (18, 2.5, 15.5),
            (20, 2.5, 17.5),
            (22, 2.5, 19.5),
            (24, 3., 21.),
        ]),
        "fine" => metric(&[
            (5, 0.5, 4.5),
            (6, 0.75, 5.2),
            (8, 0.75, 7.2),
            (8, 1., 7.),
            (10, 1., 9.),
            (10, 1.25, 8.8),
            (12, 1., 11.),
            (12, 1.25, 10.8),
            (12, 1.5, 10.5),
            (14, 1.5, 12.5),
            (16, 1.5, 14.5),
            (18, 1.5, 16.5),
            (20, 1.5, 18.5),
        ]),
        "unc" => inch(&[
            (0, 0.),
            (64, 1.5),
            (56, 1.8),
            (48, 2.1),
            (40, 2.3),
            (40, 2.6),
            (32, 2.85),
            (32, 3.5),
            (24, 3.9),
            (24, 4.5),
            (20, 5.2),
            (18, 6.6),
            (16, 8.),
            (14, 9.4),
            (13, 10.8),
            (12, 12.2),
            (11, 13.5),
            (10, 16.5),
            (9, 19.5),
            (8, 22.25),
        ]),
        "unf" => inch(&[
            (80, 1.3),
            (72, 1.6),
            (64, 1.9),
            (56, 2.1),
            (48, 2.4),
            (44, 2.7),
            (40, 3.),
            (36, 3.5),
            (32, 4.1),
            (28, 4.7),
            (28, 5.5),
            (24, 6.9),
            (24, 8.5),
            (20, 9.9),
            (20, 11.5),
            (18, 12.9),
            (18, 14.5),
            (16, 17.5),
            (14, 20.25),
            (12, 23.25),
        ]),
        _ => vec![],
    }
}
