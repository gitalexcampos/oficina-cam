//! Transfer heights of one raster operation, as src/cam/local-links.js asks
//! from cam-core/src/link.rs. The reserve of 4 um and the clearance of 0.5 mm
//! belong to that grid and have no parameter here. Nothing is certified.
use oficina_cam_core::{link_cut, link_heights, link_init, link_plan, link_stats};

type Point = [f64; 3];

/// Radial profile in the order of cutterKernelParameters.
#[derive(Clone, Copy, Debug)]
pub struct Cutter {
    pub kind: u32,
    pub radius: f64,
    pub tip: f64,
    pub tangent: f64,
    pub join: f64,
    pub slope: f64,
    pub flute: f64,
    pub reach: f64,
}

/// Nominal blank in model coordinates, without any earlier operation.
#[derive(Clone, Copy, Debug)]
pub struct Blank {
    pub low: [f64; 2],
    pub size: [f64; 2],
    pub top: f64,
    pub safe: f64,
    pub zero: f64,
}

/// One cut. `points` carry the program rounding, `ends` the planned heights.
pub struct Row {
    pub points: Vec<Point>,
    pub ends: [f64; 2],
}

const ROUNDING: f64 = 0.004;
const CLEARANCE: f64 = 0.5;
const CELLS: f64 = 65_000.;
const WORK: u32 = 12_000_000;

/// Entry and retract height of each row. This replays the thread-local grid
/// of the core from the start to the end without any call to the outside, so
/// no other request can touch that grid. Its budget bounds the whole replay.
pub fn heights(cutter: &Cutter, blank: &Blank, rows: &[Row]) -> Option<Vec<[f64; 2]>> {
    let [width, height] = blank.size;
    let mut h = (cutter.radius / 8.)
        .min(0.5)
        .max(0.05)
        .max((width * height / CELLS).sqrt());
    if !(h.is_finite() && width > 0. && height > 0.) {
        return None;
    }
    while (width / h).ceil() * (height / h).ceil() > CELLS {
        h *= 1.025;
    }
    let [nx, ny] = [width, height].map(|v| (v / h).ceil() as usize);
    let output = link_init(
        nx,
        ny,
        blank.low[0],
        blank.low[1],
        h,
        blank.top,
        WORK,
        ROUNDING,
        CLEARANCE,
        blank.safe,
        blank.zero,
        false,
        0.,
        0.,
        cutter.flute,
        cutter.reach,
        cutter.kind,
        cutter.radius,
        cutter.tip,
        cutter.tangent,
        cutter.join,
        cutter.slope,
        0.,
    );
    if output.is_null() {
        return None;
    }
    let mut out = Vec::with_capacity(rows.len());
    let mut last: Option<(Point, f64)> = None;
    for row in rows {
        let (first, end) = (*row.points.first()?, *row.points.last()?);
        let mut pair = [blank.safe; 2];
        if let Some((a, from)) = last {
            let b = first;
            // No direct link is requested. Only the two heights are used.
            link_plan(
                a[0],
                a[1],
                a[2],
                b[0],
                b[1],
                b[2],
                from,
                row.ends[0],
                f64::NAN,
                0.,
                0.,
                f64::NEG_INFINITY,
                f64::INFINITY,
            );
            pair = link_heights()?;
        }
        out.push(pair);
        link_cut(first[0], first[1], first[2], first[0], first[1], first[2]);
        for ab in row.points.windows(2) {
            let [a, b] = [ab[0], ab[1]];
            link_cut(a[0], a[1], a[2], b[0], b[1], b[2]);
        }
        last = Some((end, row.ends[1]));
    }
    (link_stats() <= WORK).then_some(out)
}
