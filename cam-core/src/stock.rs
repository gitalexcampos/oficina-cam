//! Incremental XY stock. The grid accelerates lookups; a boundary decision
//! always has a geometric witness in an already accepted cutter sweep.
use std::collections::BTreeMap;

const EPS: f64 = 1e-8;
const CACHE_LIMIT: usize = 1_000_000;
// Direct-mapped cache. Keys include the tile, so evictions can only force
// a fresh query. No full-size second grid of previous witnesses is needed.
const SLOTS: usize = 16_384;
type Cell = (i32, i32);

#[inline(always)]
fn sq(x: f64) -> f64 {
    x * x
}

// Match the two-term Math.hypot normalization of the JS reference.
// A one-ULP difference at tangency can turn a contact into apparent air.
#[inline]
pub(crate) fn js_length(x: f64, y: f64) -> f64 {
    let (x, y) = (x.abs(), y.abs());
    let scale = x.max(y);
    if scale == 0. {
        0.
    } else {
        scale * (1. + sq(x.min(y) / scale)).sqrt()
    }
}

#[derive(Clone, Copy, Default)]
#[repr(C)]
pub struct Sweep {
    pub x: f64,
    pub y: f64,
    pub dx: f64,
    pub dy: f64,
    pub den: f64,
    pub r: f64,
}
impl Sweep {
    pub fn new(x: f64, y: f64, bx: f64, by: f64, r: f64) -> Self {
        let (dx, dy) = (bx - x, by - y);
        Self {
            x,
            y,
            dx,
            dy,
            den: dx * dx + dy * dy,
            r,
        }
    }
    #[inline(always)]
    pub(crate) fn residual(&self, x: f64, y: f64) -> (f64, f64) {
        let (u, v) = (x - self.x, y - self.y);
        let t = if self.den == 0. {
            0.
        } else {
            ((u * self.dx + v * self.dy) / self.den).clamp(0., 1.)
        };
        (u - self.dx * t, v - self.dy * t)
    }
    #[inline(always)]
    fn gap(&self, x: f64, y: f64) -> f64 {
        let (u, v) = self.residual(x, y);
        sq(u) + sq(v)
    }
    #[inline(always)]
    fn covers<const POINT: bool>(&self, x: f64, y: f64, margin: f64) -> bool {
        if POINT {
            self.gap(x, y) <= sq(self.r) + EPS
        } else {
            self.contains(x, y, margin)
        }
    }
    #[inline]
    fn on_axis(&self, x: f64, y: f64, tol: f64) -> bool {
        let (u, v) = self.residual(x, y);
        u.abs() <= tol && v.abs() <= tol && js_length(u, v) <= tol
    }
    #[inline(always)]
    pub fn contains(&self, x: f64, y: f64, m: f64) -> bool {
        self.r >= m && self.gap(x, y) <= sq(self.r - m)
    }
}

#[derive(Default)]
struct Local {
    tile: usize,
    last: u32,
    seen: usize,
    floor: f64,
    ids: Vec<u32>,
}

impl Local {
    fn reset_ids(&mut self) {
        if self.ids.capacity() > 32 {
            self.ids = Vec::new();
        } else {
            self.ids.clear();
        }
    }
}

// Cells well outside the blank are infrequent but valid for approach moves.
struct Bins {
    origin: Cell,
    width: usize,
    height: usize,
    cells: Vec<Vec<u32>>,
    outside: BTreeMap<Cell, Vec<u32>>,
}
impl Bins {
    fn index(&self, (x, y): Cell) -> Option<usize> {
        let i = x.wrapping_sub(self.origin.0) as usize;
        let j = y.wrapping_sub(self.origin.1) as usize;
        if i < self.width && j < self.height {
            Some(j * self.width + i)
        } else {
            None
        }
    }
    fn insert(&mut self, s: Sweep, bx: f64, by: f64, radius: f64, id: u32) {
        for j in cell(s.y.min(by) - s.r, radius)..=cell(s.y.max(by) + s.r, radius) {
            for i in cell(s.x.min(bx) - s.r, radius)..=cell(s.x.max(bx) + s.r, radius) {
                self.add((i, j), id);
            }
        }
    }
    fn witness(&self, sweeps: &[Sweep], bin: Cell, x: f64, y: f64, m: f64) -> u32 {
        self.get(bin)
            .iter()
            .rev()
            .copied()
            .find(|&id| sweeps[id as usize].contains(x, y, m))
            .unwrap_or(0)
    }
    fn add(&mut self, cell: Cell, id: u32) {
        if let Some(i) = self.index(cell) {
            self.cells[i].push(id)
        } else {
            self.outside.entry(cell).or_default().push(id)
        }
    }
    #[inline]
    fn get(&self, cell: Cell) -> &[u32] {
        if let Some(i) = self.index(cell) {
            &self.cells[i]
        } else {
            self.outside.get(&cell).map_or(&[], Vec::as_slice)
        }
    }
}

// Hybrid restoration looks up the newest covering nominal stroke. This
// ledger cannot answer a clearance question or modify the protected stock.
pub struct Nominal {
    radius: f64,
    bins: Bins,
    sweeps: Vec<Sweep>,
}

impl Nominal {
    pub fn add(&mut self, x: f64, y: f64, bx: f64, by: f64) {
        let s = Sweep::new(x, y, bx, by, self.radius);
        self.bins
            .insert(s, bx, by, self.radius, self.sweeps.len() as u32);
        self.sweeps.push(s);
    }
    pub fn witness(&self, x: f64, y: f64, m: f64) -> u32 {
        self.bins.witness(
            &self.sweeps,
            (cell(x, self.radius), cell(y, self.radius)),
            x,
            y,
            m,
        )
    }
}

pub struct Stock {
    pub radius: f64,
    bounds: [f64; 4],
    tile: f64,
    diagonal: f64,
    padding: f64,
    origin: Cell,
    width: usize,
    height: usize,
    tiles: Vec<i32>,
    bins: Bins,
    pub sweeps: Vec<Sweep>,
    // Preserve original endpoints of full axes. Reconstructing b = a + dx
    // can lose a bit for translated models. Insets never qualify.
    exact_ends: Vec<[f64; 2]>,
    indexed: usize,
    cache: Vec<Local>,
    cached: usize,
    marks: Vec<u32>,
    epoch: u32,
    pub nearby: Vec<u32>,
}

#[inline(always)]
fn cell(v: f64, size: f64) -> i32 {
    (v / size).floor() as i32
}

impl Stock {
    pub fn new(r: f64, bounds: [f64; 4]) -> Option<Self> {
        let [x, y, u, v] = bounds;
        if !r.is_finite()
            || r <= 0.
            || !(x <= u && y <= v)
            || bounds.iter().any(|p| !p.is_finite() || (p / r).abs() > 1e8)
        {
            return None;
        }
        let tile = r / 8.;
        if !tile.is_normal() {
            return None;
        }
        let diagonal = tile * std::f64::consts::FRAC_1_SQRT_2;
        let origin = (cell(x - r, tile), cell(y - r, tile));
        let width = (cell(u + r, tile) - origin.0 + 1) as usize;
        let height = (cell(v + r, tile) - origin.1 + 1) as usize;
        let size = width.checked_mul(height)?;
        if size > 6_000_000 {
            return None;
        }
        let bw = width / 8 + 6;
        let bh = height / 8 + 6;
        let bins = Bins {
            origin: (cell(x, r) - 3, cell(y, r) - 3),
            width: bw,
            height: bh,
            cells: vec![vec![]; bw * bh],
            outside: BTreeMap::new(),
        };
        Some(Self {
            radius: r,
            bounds,
            tile,
            diagonal,
            padding: diagonal + EPS.sqrt() + 1e-9 * (1. + r),
            origin,
            width,
            height,
            tiles: Vec::new(),
            bins,
            sweeps: vec![Sweep::default()],
            exact_ends: vec![[0.; 2]],
            indexed: 0,
            cache: Vec::new(),
            cached: 0,
            marks: vec![0],
            epoch: 0,
            nearby: vec![],
        })
    }

    #[inline(always)]
    fn index(&self, (x, y): Cell) -> Option<usize> {
        let i = x.wrapping_sub(self.origin.0) as usize;
        let j = y.wrapping_sub(self.origin.1) as usize;
        if i < self.width && j < self.height {
            Some(j * self.width + i)
        } else {
            None
        }
    }
    #[inline(always)]
    fn bin(&self, x: f64, y: f64) -> Cell {
        (cell(x, self.radius), cell(y, self.radius))
    }

    pub fn nominal(&self) -> Nominal {
        Nominal {
            radius: self.radius,
            bins: Bins {
                origin: self.bins.origin,
                width: self.bins.width,
                height: self.bins.height,
                cells: vec![vec![]; self.bins.cells.len()],
                outside: BTreeMap::new(),
            },
            sweeps: vec![Sweep::default()],
        }
    }

    pub fn add(&mut self, x: f64, y: f64, bx: f64, by: f64, r: f64) {
        if self.tiles.is_empty() {
            // Empty planes and trial layouts need no stock raster.
            let size = self.width * self.height;
            self.tiles.resize(size, 0);
            self.cache.resize_with(size.min(SLOTS), Local::default);
        }
        let s = Sweep::new(x, y, bx, by, r);
        let id = self.sweeps.len() as u32;
        self.sweeps.push(s);
        if self.indexed < 125_000 {
            self.exact_ends.push([bx, by]);
            if r >= self.radius {
                self.indexed += 1
            }
        }
        self.marks.push(0);
        self.bins.insert(s, bx, by, self.radius, id);
        let (left, right, bottom, top) = (x.min(bx), x.max(bx), y.min(by), y.max(by));
        let ex = r + self.diagonal;
        let full = sq((r - self.diagonal).max(0.)) - 1e-10;
        let any = sq(ex) + 1e-10;
        for j in cell(bottom - ex, self.tile)..=cell(top + ex, self.tile) {
            for i in cell(left - ex, self.tile)..=cell(right + ex, self.tile) {
                let Some(k) = self.index((i, j)) else {
                    continue;
                };
                if self.tiles[k] > 0 {
                    continue;
                }
                let d = s.gap((i as f64 + 0.5) * self.tile, (j as f64 + 0.5) * self.tile);
                if d < full {
                    self.tiles[k] = id as i32
                } else if d <= any {
                    self.tiles[k] = -1
                }
            }
        }
    }

    // No reordering or pruning for witness identity, axis checks or link routes.
    pub fn witness(&self, x: f64, y: f64, m: f64) -> u32 {
        self.bins.witness(&self.sweeps, self.bin(x, y), x, y, m)
    }
    pub fn neighbors(&mut self, x: f64, y: f64) {
        let (u, v) = self.bin(x, y);
        self.nearby.clear();
        self.epoch = self.epoch.wrapping_add(1);
        if self.epoch == 0 {
            self.marks.fill(0);
            self.epoch = 1
        }
        for j in v.saturating_sub(1)..=v.saturating_add(1) {
            for i in u.saturating_sub(1)..=u.saturating_add(1) {
                for &id in self.bins.get((i, j)) {
                    let k = id as usize;
                    if self.marks[k] != self.epoch && self.sweeps[k].r == self.radius {
                        self.marks[k] = self.epoch;
                        self.nearby.push(id)
                    }
                }
            }
        }
    }
    pub fn axis(&self, x: f64, y: f64, bx: f64, by: f64) -> bool {
        self.bins.get(self.bin(x, y)).iter().rev().any(|&id| {
            let s = self.sweeps[id as usize];
            let tol = s.r - self.radius + 1e-9;
            if tol < 0. {
                return false;
            }
            if s.r >= self.radius {
                if let Some(&end) = self.exact_ends.get(id as usize) {
                    let start = [s.x, s.y];
                    if ([x, y] == start || [x, y] == end) && ([bx, by] == end || [bx, by] == start)
                    {
                        return true;
                    }
                }
            }
            // Match the reference's reconstructed endpoint before projection.
            let line = Sweep::new(s.x, s.y, s.x + s.dx, s.y + s.dy, s.r);
            line.on_axis(x, y, tol) && line.on_axis(bx, by, tol)
        })
    }
    pub fn disk(&self, x: f64, y: f64, reach: f64) -> bool {
        if self.tiles.is_empty() {
            return false;
        }
        let extent = reach + self.diagonal + 1e-8;
        let min = cell(y - reach, self.tile);
        let max = cell(y + reach, self.tile);
        if min < self.origin.1 || max >= self.origin.1 + self.height as i32 {
            return false;
        }
        for j in min..=max {
            let dy = (j as f64 + 0.5) * self.tile - y;
            let span = (sq(extent) - sq(dy)).max(0.).sqrt();
            let Some(a) = self.index((cell(x - span, self.tile), j)) else {
                return false;
            };
            let Some(b) = self.index((cell(x + span, self.tile), j)) else {
                return false;
            };
            if self.tiles[a..=b].iter().any(|&t| t <= 0) {
                return false;
            }
        }
        true
    }

    // A cache hit can skip older capsules only when their entire tile is
    // already covered to at least the depth they could possibly reach.
    fn candidates(
        &mut self,
        idx: Option<usize>,
        pos: Cell,
        bin: Cell,
        margin: f64,
    ) -> (&[u32], &[Sweep]) {
        let src = self.bins.get(bin);
        let Some(k) = idx else {
            return (src, &self.sweeps);
        };
        let slot = k & (SLOTS - 1);
        let c = &mut self.cache[slot];
        if c.tile != k {
            self.cached -= c.ids.len();
            c.reset_ids();
            c.seen = 0;
            c.floor = 0.;
            c.last = 0;
            c.tile = k;
        }
        let limit = self.radius * 0.2;
        if src.len() < 16 || margin > limit {
            return (src, &self.sweeps);
        }
        if c.floor < limit && c.seen < src.len() {
            if self.cached + src.len() - c.seen > CACHE_LIMIT {
                self.cache.fill_with(Local::default);
                self.cached = 0;
                return (src, &self.sweeps);
            }
            let c = &mut self.cache[slot];
            let cx = (pos.0 as f64 + 0.5) * self.tile;
            let cy = (pos.1 as f64 + 0.5) * self.tile;
            self.cached -= c.ids.len();
            for &id in &src[c.seen..] {
                let s = &self.sweeps[id as usize];
                let gap = s.gap(cx, cy);
                if gap > sq(s.r + self.padding) {
                    continue;
                }
                let depth = s.r - gap.sqrt();
                if depth + self.padding < c.floor {
                    continue;
                }
                c.floor = c.floor.max(depth - self.padding);
                if c.floor >= limit {
                    c.reset_ids();
                    c.ids.push(id);
                    break;
                }
                c.ids.push(id);
            }
            self.cached += c.ids.len();
            c.seen = src.len();
        }
        (&self.cache[slot].ids, &self.sweeps)
    }

    // POINT allows the reference's squared epsilon. Disk certificates never
    // use that epsilon, even when margin happens to be zero.
    #[inline]
    pub fn clear<const POINT: bool>(&mut self, x: f64, y: f64, m: f64) -> bool {
        let [l, b, r, t] = self.bounds;
        if x < l || x > r || y < b || y > t {
            let dx = (l - x).max(x - r).max(0.);
            let dy = (b - y).max(y - t).max(0.);
            if POINT || dx > m || dy > m || js_length(dx, dy) > m {
                return true;
            }
        }
        if self.tiles.is_empty() {
            return false;
        }
        let pos = (cell(x, self.tile), cell(y, self.tile));
        let idx = self.index(pos);
        if let Some(k) = idx {
            let w = self.tiles[k];
            if POINT && w >= 0 {
                return w > 0;
            }
            if w == 0 {
                return false;
            }
            if w > 0 {
                let inside = self.tile * 0.5 - m;
                if inside >= 0.
                    && (x - (pos.0 as f64 + 0.5) * self.tile).abs() <= inside
                    && (y - (pos.1 as f64 + 0.5) * self.tile).abs() <= inside
                {
                    return true;
                }
                if self.sweeps[w as usize].contains(x, y, m) {
                    return true;
                }
            }
            // Underflow to -0 can put a negative coordinate in bin 0
            // even though its finer tile is -1. Never share candidate
            // lists or hints between different bins in that tile.
            if (pos.0 == -1 && x / self.radius == 0.) || (pos.1 == -1 && y / self.radius == 0.) {
                return self
                    .bins
                    .get(self.bin(x, y))
                    .iter()
                    .rev()
                    .any(|&id| self.sweeps[id as usize].covers::<POINT>(x, y, m));
            }
            let c = &self.cache[k & (SLOTS - 1)];
            let last = c.last;
            if c.tile == k && last > 0 && last != w as u32 {
                let s = &self.sweeps[last as usize];
                if s.covers::<POINT>(x, y, m) {
                    return true;
                }
            }
        } else if POINT {
            return false;
        }
        // tile = radius / 8 exactly for a normal tile. Arithmetic right
        // shift also implements floor division for negative cell indices.
        // Unbounded out-of-grid probes can have saturated indices.
        let bin = if idx.is_some() {
            (pos.0 >> 3, pos.1 >> 3)
        } else {
            self.bin(x, y)
        };
        let (ids, sweeps) = self.candidates(idx, pos, bin, m);
        for &id in ids.iter().rev() {
            let s = &sweeps[id as usize];
            if s.covers::<POINT>(x, y, m) {
                if let Some(k) = idx {
                    let c = &mut self.cache[k & (SLOTS - 1)];
                    if c.tile == k {
                        c.last = id;
                    }
                }
                return true;
            }
        }
        false
    }
}
