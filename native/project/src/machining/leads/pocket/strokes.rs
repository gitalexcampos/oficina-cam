//! pocketGroups and nearestStroke: the strokes of a layer by opening, and the
//! oracle that decides if a move fits.
use super::*;

/// What the cutter may not cross, negative outside the opening.
pub(in crate::machining) trait Boundary {
    fn query(&mut self, at: Point) -> Plan<(f64, Option<Point>)>;
    fn clearance(&mut self, a: Point, b: Point) -> Plan<f64>;
}

/// A union of openings: the largest distance certifies it.
impl Boundary for Vec<Region> {
    fn query(&mut self, at: Point) -> Plan<(f64, Option<Point>)> {
        let mut best = (f64::NEG_INFINITY, None);
        for region in self {
            let (d, nearest) = Region::query(region, at)?;
            if best.1.is_none() || d > best.0 {
                best = (d, Some(nearest));
            }
        }
        Ok(best)
    }

    fn clearance(&mut self, a: Point, b: Point) -> Plan<f64> {
        let mut best = -1_f64;
        for region in self {
            best = best.max(Region::clearance(region, a, b)?);
        }
        Ok(best)
    }
}

/// The cells of the opening in the stock grid.
#[derive(Clone, Copy, Default)]
pub(in crate::machining) struct Window {
    pub h: f64,
    pub x0: f64,
    pub y0: f64,
    pub nx: usize,
    pub ny: usize,
    pub grid: [i64; 2],
}

/// One layer of one opening, before the links between its rows.
pub(in crate::machining) struct Layer<'a> {
    pub window: Window,
    /// Cells of the offset, with a border of one cell around the window.
    pub mask: &'a [bool],
    pub z: f64,
    pub pocket: usize,
    pub cut_radius: f64,
    pub round: &'a dyn Fn(Pose) -> Pose,
}

pub(super) fn flat([x, y, _]: Pose) -> Point {
    [x, y]
}

/// Room around a move, both as planned and as the program writes it.
pub(super) struct Clear<'a> {
    pub boundary: &'a mut dyn Boundary,
    pub round: &'a dyn Fn(Pose) -> Pose,
    pub guard: f64,
}

impl Clear<'_> {
    pub fn check(&mut self, a: Pose, b: Pose) -> Plan<bool> {
        let rounded = [a, b].map(|q| flat((self.round)(q)));
        Ok(self.boundary.clearance(flat(a), flat(b))? >= self.guard
            && self.boundary.clearance(rounded[0], rounded[1])? >= self.guard)
    }
}

#[derive(Default)]
pub(super) struct Group {
    pub rows: Vec<usize>,
    /// Entry and exit candidates, in the order of the picks.
    pub candidates: [Vec<Candidate>; 2],
    pub chosen: [Option<Candidate>; 2],
    /// The opening above this one.
    pub parent: Option<usize>,
    pub owner: usize,
    pub bounds: Option<[Point; 2]>,
}

pub(super) struct Groups {
    pub rows: Vec<Group>,
    pub labels: Vec<usize>,
}

/// Openings of the layer above, by cell.
pub(super) struct Above {
    pub window: Window,
    pub labels: Vec<usize>,
    pub owners: Vec<usize>,
}

/// pocketGroups. The padded mask only parts the strokes. The full clearance
/// decides if a move is admissible.
pub(super) fn groups(paths: &[Vec<Pose>], data: &Layer, above: Option<&Above>) -> Groups {
    let Window { h, x0, y0, .. } = data.window;
    let (nx, mask) = (data.window.nx + 2, data.mask);
    let mut labels = vec![0; mask.len()];
    let mut list: Vec<Group> = Vec::new();
    let parent = |k: usize| {
        let above = above?;
        let shift = |i: usize| data.window.grid[i] - above.window.grid[i];
        let (wide, high) = (above.window.nx as i64 + 2, above.window.ny as i64 + 2);
        let (x, y) = ((k % nx) as i64 + shift(0), (k / nx) as i64 + shift(1));
        if x < 1 || x >= wide - 1 || y < 1 || y >= high - 1 {
            return None;
        }
        let label = above.labels[(y * wide + x) as usize];
        label.checked_sub(1).map(|i| above.owners[i])
    };
    let mut label = |point: Pose, list: &mut Vec<Group>| {
        let x = ((point[0] - x0) / h).floor() + 1.;
        let y = ((point[1] - y0) / h).floor() + 1.;
        if !(x >= 1. && x <= data.window.nx as f64 && y >= 1. && y <= data.window.ny as f64) {
            return 0;
        }
        let k = y as usize * nx + x as usize;
        if labels[k] != 0 || !mask[k] {
            return labels[k];
        }
        let id = list.len() + 1;
        labels[k] = id;
        let mut queue = vec![k];
        while let Some(i) = queue.pop() {
            for j in [i - 1, i + 1, i - nx, i + nx] {
                if mask[j] && labels[j] == 0 {
                    labels[j] = id;
                    queue.push(j);
                }
            }
        }
        list.push(Group {
            parent: parent(k),
            ..Group::default()
        });
        id
    };
    for (i, row) in paths.iter().enumerate() {
        // Refined contours can lie just outside the discovery mask.
        let mut id = 0;
        for &q in row {
            id = label(q, &mut list);
            if id != 0 {
                break;
            }
        }
        if id == 0 {
            list.push(Group::default());
            id = list.len();
        }
        list[id - 1].rows.push(i);
    }
    Groups { rows: list, labels }
}

/// The stroke of one opening nearest to a position.
pub(super) struct Stroke {
    pub group: usize,
    pub point: Pose,
    pub segment: [Pose; 2],
    pub index: usize,
    pub distance: f64,
    pub edge: bool,
    pub ambiguous: bool,
}

pub(super) fn nearest(
    group: &mut Group,
    id: usize,
    paths: &[Vec<Pose>],
    q: Point,
    limit: f64,
) -> Option<Stroke> {
    let [low, high] = *group.bounds.get_or_insert_with(|| {
        let mut bounds = [[f64::INFINITY; 2], [f64::NEG_INFINITY; 2]];
        for p in group.rows.iter().flat_map(|&i| &paths[i]) {
            for k in 0..2 {
                bounds[0][k] = bounds[0][k].min(p[k]);
                bounds[1][k] = bounds[1][k].max(p[k]);
            }
        }
        bounds
    });
    if (0..2).any(|k| q[k] < low[k] - limit || q[k] > high[k] + limit) {
        return None;
    }
    let mut best: Option<Stroke> = None;
    for &index in &group.rows {
        let row = &paths[index];
        for (k, &a) in row.iter().enumerate() {
            let b = *row.get(k + 1).unwrap_or(&a);
            let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
            let length = dx * dx + dy * dy;
            let t = if length != 0. {
                (((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / length).clamp(0., 1.)
            } else {
                0.
            };
            let d = distance([q[0] - a[0] - t * dx, q[1] - a[1] - t * dy], [0.; 2]);
            if best.as_ref().is_none_or(|best| d < best.distance) {
                best = Some(Stroke {
                    group: id,
                    point: [a[0] + dx * t, a[1] + dy * t, a[2]],
                    segment: [a, b],
                    index,
                    distance: d,
                    edge: false,
                    ambiguous: false,
                });
            }
        }
    }
    best
}
