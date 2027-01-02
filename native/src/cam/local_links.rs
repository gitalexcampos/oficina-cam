//! Transfer heights of one raster operation, as src/cam/local-links.js asks
//! from cam-core/src/link.rs. The reserve of 4 um and the clearance of 0.5 mm
//! belong to that grid and have no parameter here. Nothing is certified.
use oficina_cam_core::{LinkReplay, link_cut, link_heights, link_init, link_plan, link_stats};
use oficina_cam_core::{timing_init, timing_plan, timing_push, timing_run};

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

/// Starts the grid of the core. `mounted` carries the shank and holder radii
/// of a scallop, whose rapids may leave the straight line between two rows.
fn start(cutter: &Cutter, blank: &Blank, mounted: Option<[f64; 2]>) -> Option<()> {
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
    let [shank, holder] = mounted.unwrap_or_default();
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
        mounted.is_some(),
        shank,
        holder,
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
    (!output.is_null()).then_some(())
}

/// Entry and retract height of each row. This replays the thread-local grid
/// of the core from the start to the end without any call to the outside, so
/// no other request can touch that grid. Its budget bounds the whole replay.
pub fn heights(cutter: &Cutter, blank: &Blank, rows: &[Row]) -> Option<Vec<[f64; 2]>> {
    start(cutter, blank, None)?;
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

/// The same grid, one call at a time. The caller decides which connections are
/// cuts, because those also lower the stock seen by the next rows. Past the
/// budget no cell is lowered and each height comes from the full blank.
pub struct Replay(LinkReplay);

impl Replay {
    pub fn new(cutter: &Cutter, blank: &Blank, mounted: Option<[f64; 2]>) -> Option<Self> {
        start(cutter, blank, mounted)?;
        LinkReplay::take().map(Self)
    }

    pub fn cut(&mut self, a: Point, b: Point) {
        self.0.cut(a, b);
    }

    /// Entry and retract. `ends` are the planned heights before rounding.
    pub fn plan(&mut self, a: Point, b: Point, ends: [f64; 2]) -> [f64; 2] {
        self.0.plan(a, b, ends[0], ends[1])
    }
}

/// One straight move of an operation, with its direction in work axes.
#[derive(Clone, Copy, Debug)]
pub struct Move {
    pub rapid: bool,
    pub exact: bool,
    pub feed: f64,
    pub length: f64,
    /// Direction at the start and, without a turn, all along it.
    pub tangent: Point,
    pub turn: Option<Turn>,
}

/// One chord of an arc in the XY plane of the program.
#[derive(Clone, Copy, Debug)]
pub struct Turn {
    pub radius: f64,
    /// Direction at the end.
    pub end: Point,
    /// The next chords belong to the same command.
    pub first: bool,
}

const RAPID: u32 = 1;
const DWELL: u32 = 2;
const SAME: u32 = 8;
const EXACT: u32 = 16;
/// The axes X and Y of an arc.
const PLANE: u32 = 64 | 128;

/// Seconds of one operation on the machine of defaultMachineProfile, with the
/// spindle pause of simulation.js. It only compares two sets of heights.
pub fn seconds(moves: &[Move]) -> Option<f64> {
    let (feed, acceleration) = (3000., 150.);
    timing_init(
        feed,
        feed,
        acceleration,
        0.02,
        feed,
        feed,
        feed,
        acceleration,
        acceleration,
        acceleration,
    );
    if timing_push(DWELL, 3., 0., 0., 0., 0., 0., 0., 0., 0.) != 0 {
        return None;
    }
    for m in moves {
        let flags = if m.rapid { RAPID } else { 0 } | if m.exact { EXACT } else { 0 };
        let (radius, end, arc) = match &m.turn {
            Some(turn) if turn.first => (turn.radius, turn.end, PLANE),
            Some(turn) => (turn.radius, turn.end, PLANE | SAME),
            None => (0., m.tangent, 0),
        };
        let ([x, y, z], [u, v, w], flags) = (m.tangent, end, flags | arc);
        if timing_push(flags, m.length, m.feed, radius, x, y, z, u, v, w) != 0 {
            return None;
        }
    }
    timing_plan();
    Some(timing_run(0, moves.len() + 1, 0.))
}
