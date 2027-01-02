//! Conventional Z-level roughing. The height fields live across levels;
//! closed-cell coverage and center coverage answer different questions.
use crate::{isolines, pocket::squared_distances, stock::js_length as hypot};
use std::cell::RefCell;
use std::ops::Range;

const NONE: u32 = u32::MAX;
type Point = [f64; 2];

#[derive(Clone, Copy)]
struct Segment {
    from: Point,
    to: Point,
    dx: f64,
    dy: f64,
    q: f64,
}
impl Segment {
    fn new(ax: f64, ay: f64, bx: f64, by: f64) -> Self {
        let (dx, dy) = (bx - ax, by - ay);
        Self {
            from: [ax, ay],
            to: [bx, by],
            dx,
            dy,
            q: dx * dx + dy * dy,
        }
    }
    #[inline]
    fn distance(&self, x: f64, y: f64) -> f64 {
        let (u, v) = (x - self.from[0], y - self.from[1]);
        let t = if self.q > 0. {
            ((u * self.dx + v * self.dy) / self.q).clamp(0., 1.)
        } else {
            0.
        };
        hypot(u - t * self.dx, v - t * self.dy)
    }
}

struct Sweep {
    line: Segment,
    radius: f64,
    z: f64,
}
struct Boundary {
    sweep: u32,
    previous: u32,
}
struct Grid {
    nx: usize,
    ny: usize,
    x0: f64,
    y0: f64,
    h: f64,
    diag: f64,
    adaptive: bool,
    transfers_only: bool,
    initial: Vec<f64>,
    model: Vec<f64>,
    stock: Vec<u8>,
    selected: Vec<u8>,
    cleared: Vec<f64>,
    centers: Vec<f64>,
    mask: Vec<u8>,
    fresh: Vec<u8>,
    distance: Vec<f64>,
    selection: Vec<f64>,
    labels: Vec<i32>,
    // Only boundary cells need individual segment witnesses. Avoid an array
    // object per stock cell and store each segment just once.
    heads: Vec<u32>,
    links: Vec<Boundary>,
    sweeps: Vec<Sweep>,
    output: Vec<f64>,
}

fn distance_field(mask: &[u8], field: &mut [f64], nx: usize, ny: usize, h: f64) {
    for (v, &inside) in field.iter_mut().zip(mask) {
        *v = if inside != 0 { 1e12 } else { 0. };
    }
    squared_distances(field, nx, ny);
    for v in field {
        *v = v.sqrt() * h;
    }
}

impl Grid {
    fn components(&mut self, threshold: f64) {
        distance_field(&self.mask, &mut self.distance, self.nx, self.ny, self.h);
        self.labels.fill(-1);
        self.output.clear();
        let mut queue = Vec::new();
        let nx = self.nx;
        for k in 0..self.labels.len() {
            if self.labels[k] != -1 || self.mask[k] == 0 || self.distance[k] < threshold {
                continue;
            }
            let id = (self.output.len() / 4) as i32;
            let (mut external, mut max, mut seed, mut stock) = (false, 0., 0, 0usize);
            self.labels[k] = id;
            queue.clear();
            queue.push(k);
            let mut head = 0;
            while head < queue.len() {
                let cell = queue[head];
                head += 1;
                let (x, y) = (cell % nx, cell / nx);
                external |= x == 0 || y == 0 || x + 1 == nx || y + 1 == self.ny;
                if self.stock[cell] != 0 {
                    stock += 1;
                    if self.distance[cell] > max {
                        max = self.distance[cell];
                        seed = cell;
                    }
                }
                // Preserve breadth-first order for equal maxima.
                let mut visit = |i: usize| {
                    if self.labels[i] == -1 && self.mask[i] != 0 && self.distance[i] >= threshold {
                        self.labels[i] = id;
                        queue.push(i);
                    }
                };
                if x > 0 {
                    visit(cell - 1);
                }
                if x + 1 < nx {
                    visit(cell + 1);
                }
                if y > 0 {
                    visit(cell - nx);
                }
                if y + 1 < self.ny {
                    visit(cell + nx);
                }
            }
            if stock > 0 {
                self.output
                    .extend([u8::from(external) as f64, max, seed as f64, stock as f64]);
            } else {
                for &i in &queue {
                    self.labels[i] = -2;
                }
            }
        }
    }
    fn ranges(&self, line: &Segment, r: f64) -> [Range<usize>; 2] {
        let bounds = |axis: usize, base: f64, n: usize| {
            let (a, b) = (line.from[axis], line.to[axis]);
            let lo = ((a.min(b) - r - base) / self.h).floor() as usize;
            let hi = (((a.max(b) + r - base) / self.h).ceil() + 1.) as usize;
            lo..hi.min(n)
        };
        [bounds(0, self.x0, self.nx), bounds(1, self.y0, self.ny)]
    }
    #[inline]
    fn x(&self, i: usize) -> f64 {
        self.x0 + (i as f64 + 0.5) * self.h
    }
    #[inline]
    fn y(&self, j: usize) -> f64 {
        self.y0 + (j as f64 + 0.5) * self.h
    }
    #[inline]
    fn remaining(&self, k: usize) -> f64 {
        self.initial[k].min(self.cleared[k])
    }

    fn cut(&mut self, line: Segment, r: f64, z: f64, disk: bool) -> f64 {
        let [cols, rows] = self.ranges(&line, r);
        let mut removed = 0.;
        let id = self.sweeps.len() as u32;
        for j in rows {
            let y = self.y(j);
            for i in cols.clone() {
                let k = j * self.nx + i;
                // Engagement-controlled roughing needs just the whole-cell
                // envelope. It cannot remove more stock below this cut Z.
                if self.transfers_only && self.cleared[k] <= z {
                    continue;
                }
                let d = line.distance(self.x(i), y);
                if !self.transfers_only && d <= r {
                    self.centers[k] = self.centers[k].min(z);
                }
                if d + self.diag <= r {
                    if self.stock[k] != 0 {
                        removed += (self.remaining(k) - z).max(0.) * self.h * self.h;
                    }
                    self.cleared[k] = self.cleared[k].min(z);
                } else if self.adaptive && !disk && d - self.diag <= r {
                    if self.sweeps.len() == id as usize {
                        self.sweeps.push(Sweep { line, radius: r, z });
                    }
                    let previous = self.heads[k];
                    self.heads[k] = self.links.len() as u32;
                    self.links.push(Boundary {
                        sweep: id,
                        previous,
                    });
                }
            }
        }
        removed
    }
    fn point_cleared(&self, k: usize, x: f64, y: f64, z: f64) -> bool {
        if self.remaining(k) <= z + 1e-8 {
            return true;
        }
        let mut index = self.heads[k];
        while index != NONE {
            let link = &self.links[index as usize];
            let sweep = &self.sweeps[link.sweep as usize];
            if sweep.z <= z + 1e-8 && sweep.line.distance(x, y) <= sweep.radius {
                return true;
            }
            index = link.previous;
        }
        false
    }
    // The same cell ranges serve four contracts. A gain witness must fit
    // inside the disk. A clearance certificate must include touching cells.
    fn probe(&self, line: Segment, r: f64, z: f64, what: u32) -> f64 {
        let [cols, rows] = self.ranges(&line, r);
        let mut highest = f64::NEG_INFINITY;
        for j in rows {
            let y = self.y(j);
            for i in cols.clone() {
                let k = j * self.nx + i;
                if what == GAIN {
                    if self.stock[k] != 0
                        && self.mask[k] != 0
                        && self.fresh[k] != 0
                        && self.initial[k].min(self.centers[k]) > z + 0.001
                        && line.distance(self.x(i), y) + self.diag <= r
                    {
                        return 1.;
                    }
                    continue;
                }
                let height = self.remaining(k);
                if what == REMAINING && (self.selected[k] == 0 || !self.initial[k].is_finite()) {
                    continue;
                }
                if (what != HIGHEST && height <= z + 1e-8) || (what == HIGHEST && height <= highest)
                {
                    continue;
                }
                if line.distance(self.x(i), y) <= r + self.diag {
                    if what != HIGHEST {
                        return 1.;
                    }
                    highest = height;
                }
            }
        }
        if what == HIGHEST {
            highest
        } else {
            0.
        }
    }
    fn clearance(&self, x: f64, y: f64, field: &[f64]) -> f64 {
        let (i, j) = (
            ((x - self.x0) / self.h).floor(),
            ((y - self.y0) / self.h).floor(),
        );
        if i < 0. || j < 0. || i >= self.nx as f64 || j >= self.ny as f64 {
            return f64::NEG_INFINITY;
        }
        let (i, j) = (i as usize, j as usize);
        let mut bound: f64 = 0.;
        for yy in j.saturating_sub(1)..=(j + 1).min(self.ny - 1) {
            for xx in i.saturating_sub(1)..=(i + 1).min(self.nx - 1) {
                bound = bound.max(
                    field[yy * self.nx + xx] - self.diag - hypot(x - self.x(xx), y - self.y(yy)),
                );
            }
        }
        bound
    }
}

const HIGHEST: u32 = 0;
const REMAINING: u32 = 2;
const GAIN: u32 = 3;

thread_local! {
    static JOB:RefCell<Option<Grid>>=const{RefCell::new(None)};
}
fn with_grid<T>(f: impl FnOnce(&mut Grid) -> T) -> T {
    JOB.with(|job| f(job.borrow_mut().as_mut().unwrap()))
}

#[no_mangle]
pub extern "C" fn conventional_init(
    nx: usize,
    ny: usize,
    h: f64,
    x0: f64,
    y0: f64,
    adaptive: bool,
    selection: bool,
) -> bool {
    init(nx, ny, h, x0, y0, adaptive, selection, false)
}

// Controlled roughing certifies links against emitted cuts only. It does not
// construct distance fields, contact witnesses, labels or offset contours.
#[no_mangle]
pub extern "C" fn link_grid_init(nx: usize, ny: usize, h: f64, x0: f64, y0: f64) -> bool {
    init(nx, ny, h, x0, y0, false, false, true)
}

#[allow(clippy::too_many_arguments)]
fn init(
    nx: usize,
    ny: usize,
    h: f64,
    x0: f64,
    y0: f64,
    adaptive: bool,
    selection: bool,
    transfers_only: bool,
) -> bool {
    let Some(n) = nx.checked_mul(ny) else {
        return false;
    };
    if n == 0 || n > 180000 || !(h > 0.) {
        return false;
    }
    let planning = if transfers_only { 0 } else { n };
    JOB.with(|job| {
        *job.borrow_mut() = Some(Grid {
            nx,
            ny,
            x0,
            y0,
            h,
            diag: h * std::f64::consts::SQRT_2 / 2.,
            adaptive,
            transfers_only,
            initial: vec![0.; n],
            model: vec![0.; planning],
            stock: vec![0; n],
            selected: vec![0; planning],
            cleared: vec![f64::INFINITY; n],
            centers: vec![f64::INFINITY; planning],
            mask: vec![0; planning],
            fresh: vec![1; planning],
            labels: vec![-1; planning],
            distance: vec![0.; planning],
            selection: vec![0.; if selection { n } else { 0 }],
            heads: vec![NONE; if adaptive { n } else { 0 }],
            links: vec![],
            sweeps: vec![],
            output: vec![],
        })
    });
    true
}

// Buffers are borrowed only until the next call that can allocate.
#[no_mangle]
pub extern "C" fn conventional_buffer(id: u32) -> usize {
    with_grid(|g| match id {
        0 => g.initial.as_mut_ptr() as usize,
        1 => g.model.as_mut_ptr() as usize,
        2 => g.stock.as_mut_ptr() as usize,
        3 => g.selected.as_mut_ptr() as usize,
        4 => g.mask.as_mut_ptr() as usize,
        5 => g.fresh.as_mut_ptr() as usize,
        6 => g.distance.as_ptr() as usize,
        7 => g.labels.as_ptr() as usize,
        8 => g.output.as_ptr() as usize,
        9 => g.cleared.as_ptr() as usize,
        10 => g.selection.as_ptr() as usize,
        _ => 0,
    })
}

#[no_mangle]
pub extern "C" fn conventional_selection() {
    with_grid(|g| distance_field(&g.selected, &mut g.selection, g.nx, g.ny, g.h))
}

#[no_mangle]
pub extern "C" fn conventional_mask(z: f64, allowance: f64, outside: bool) {
    with_grid(|g| {
        for i in 0..g.mask.len() {
            let border = outside
                && (i < g.nx || i >= (g.ny - 1) * g.nx || i % g.nx == 0 || i % g.nx + 1 == g.nx);
            g.mask[i] = u8::from(
                border || g.selected[i] != 0 && g.model[i] + allowance + 0.002 <= z + 1e-8,
            );
        }
    })
}

#[no_mangle]
pub extern "C" fn conventional_layer(threshold: f64, main: bool) -> usize {
    with_grid(|g| {
        if main {
            g.heads.fill(NONE);
            g.links.clear();
            g.sweeps.clear();
            g.fresh.fill(1);
        }
        g.components(threshold);
        g.output.len()
    })
}
#[no_mangle]
pub extern "C" fn conventional_fronts(level: f64) -> usize {
    with_grid(|g| {
        isolines::fronts(
            &g.distance,
            [g.nx, g.ny],
            g.h,
            level,
            [g.x0 + g.h / 2., g.y0 + g.h / 2.],
            &mut g.output,
        );
        g.output.len()
    })
}
#[no_mangle]
pub extern "C" fn conventional_cut(
    ax: f64,
    ay: f64,
    bx: f64,
    by: f64,
    r: f64,
    z: f64,
    disk: bool,
) -> f64 {
    with_grid(|g| g.cut(Segment::new(ax, ay, bx, by), r, z, disk))
}
#[no_mangle]
pub extern "C" fn conventional_probe(
    ax: f64,
    ay: f64,
    bx: f64,
    by: f64,
    r: f64,
    z: f64,
    what: u32,
) -> f64 {
    with_grid(|g| g.probe(Segment::new(ax, ay, bx, by), r, z, what))
}
#[no_mangle]
pub extern "C" fn conventional_point(k: usize, x: f64, y: f64, z: f64) -> bool {
    with_grid(|g| g.point_cleared(k, x, y, z))
}
#[no_mangle]
pub extern "C" fn conventional_safe(
    ax: f64,
    ay: f64,
    bx: f64,
    by: f64,
    r: f64,
    allowance: f64,
    extra: f64,
) -> bool {
    with_grid(|g| {
        let (dx, dy) = (bx - ax, by - ay);
        let len = hypot(dx, dy);
        let parts = (len / (g.h / 2.).min(r / 4.)).ceil().max(1.);
        let margin = len / parts / 2. + 0.004 + extra;
        let field = if g.adaptive {
            &g.selection
        } else {
            &g.distance
        };
        for k in 0..=parts as u64 {
            let t = k as f64 / parts;
            if g.clearance(ax + t * dx, ay + t * dy, field) < r + allowance + margin {
                return false;
            }
        }
        true
    })
}

#[cfg(feature = "rust-kernels")]
pub mod bridge;
