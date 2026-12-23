//! Conservative raster for parallel paths. Triangle batches and the grid
//! live only in this operation's own Wasm instance.
use super::{hypot, Point, Tool};
use std::cell::RefCell;

const BATCH: usize = 1024;
struct Grid {
    nx: i32,
    ny: i32,
    h: f64,
    floor: f64,
    cells: Vec<f64>,
    work: usize,
    input: Vec<[f64; 9]>,
    cutter: Option<(Tool, f64, f64)>,
    queries: usize,
}

thread_local! {
    static GRID: RefCell<Option<Grid>> = const { RefCell::new(None) };
}

// The clipper preserves winding and interpolates from the same endpoint as
// JS. Even allowing duplicate boundary vertices, each half-plane produces
// at most n + floor(n/2) vertices (3 -> 4 -> 6 -> 9 -> 13).
type Poly = [Point; 16];
fn clip(src: &[Point], dst: &mut Poly, axis: usize, k: f64, above: bool) -> usize {
    let inside = |v| if above { v >= k } else { v <= k };
    let mut count = 0;
    for (i, a) in src.iter().enumerate() {
        let b = &src[if i + 1 == src.len() { 0 } else { i + 1 }];
        let take = inside(a[axis]);
        if take {
            dst[count] = *a;
            count += 1;
        }
        if take != inside(b[axis]) {
            let f = (k - a[axis]) / (b[axis] - a[axis]);
            dst[count] = std::array::from_fn(|j| a[j] + f * (b[j] - a[j]));
            count += 1;
        }
    }
    count
}

fn cell(x: f64, h: f64) -> i32 {
    (x / h).floor() as i32
}

// f64::max may choose either sign of zero. JS Math.max prefers +0.
#[inline]
fn max_z(a: f64, b: f64) -> f64 {
    if b > a || (b == a && !b.is_sign_negative()) {
        b
    } else {
        a
    }
}

impl Grid {
    fn facet(&mut self, t: [f64; 9]) -> bool {
        let h = self.h;
        let x0 = cell(t[0].min(t[3]).min(t[6]), h).max(0);
        let x1 = cell(t[0].max(t[3]).max(t[6]), h).min(self.nx - 1);
        let y0 = cell(t[1].min(t[4]).min(t[7]), h).max(0);
        let y1 = cell(t[1].max(t[4]).max(t[7]), h).min(self.ny - 1);
        if x1 < x0 || y1 < y0 {
            return true;
        }
        self.work += ((x1 - x0 + 1) * (y1 - y0 + 1)) as usize;
        if self.work > 18_000_000 {
            return false;
        }
        // When tolerance mode has no stock envelope only h is needed. Still
        // charge every bounding box, including horizontal floor triangles.
        if self.cells.is_empty()
            || (self.floor < 0. && t[2] == self.floor && t[5] == self.floor && t[8] == self.floor)
        {
            return true;
        }
        let tri = [[t[0], t[1], t[2]], [t[3], t[4], t[5]], [t[6], t[7], t[8]]];
        let mut a = [[0.; 3]; 16];
        let mut b = a;
        let mut c = a;
        // Reuse the X clip for all rows in this column. The facets still
        // update each cell in their original order.
        for x in x0..=x1 {
            let n = clip(&tri, &mut a, 0, x as f64 * h, true);
            let n = clip(&a[..n], &mut b, 0, (x + 1) as f64 * h, false);
            if n == 0 {
                continue;
            }
            for y in y0..=y1 {
                let m = clip(&b[..n], &mut a, 1, y as f64 * h, true);
                let m = clip(&a[..m], &mut c, 1, (y + 1) as f64 * h, false);
                let height = &mut self.cells[(y * self.nx + x) as usize];
                for p in &c[..m] {
                    *height = max_z(*height, p[2]);
                }
            }
        }
        true
    }

    fn height(&mut self, x: f64, y: f64) -> f64 {
        let (tool, extra, allowance) = self.cutter.unwrap();
        let r = tool.radius;
        let h = self.h;
        let x0 = cell(x - r - extra, h).max(0);
        let x1 = cell(x + r + extra, h).min(self.nx - 1);
        let y0 = cell(y - r - extra, h).max(0);
        let y1 = cell(y + r + extra, h).min(self.ny - 1);
        let mut best = self.floor;
        if x1 >= x0 && y1 >= y0 {
            self.queries += ((x1 - x0 + 1) * (y1 - y0 + 1)) as usize;
            if self.queries > 50_000_000 {
                return f64::NAN;
            }
            for j in y0..=y1 {
                let dy = (j as f64 * h - y).max(0.).max(y - (j + 1) as f64 * h);
                for i in x0..=x1 {
                    let dx = (i as f64 * h - x).max(0.).max(x - (i + 1) as f64 * h);
                    let dist = (hypot(dx, dy) - extra).max(0.);
                    if dist <= r {
                        best = max_z(
                            best,
                            self.cells[(j * self.nx + i) as usize] - tool.offset(dist),
                        );
                    }
                }
            }
        }
        best + allowance + 0.002
    }
}

#[no_mangle]
pub extern "C" fn parallel_grid_init(
    nx: i32,
    ny: i32,
    h: f64,
    z: f64,
    raster: bool,
) -> *mut [f64; 9] {
    if nx <= 0
        || ny <= 0
        || i64::from(nx) * i64::from(ny) > 180_000
        || !h.is_finite()
        || h <= 0.
        || !z.is_finite()
    {
        return std::ptr::null_mut();
    }
    GRID.with_borrow_mut(|state| {
        let g = state.insert(Grid {
            nx,
            ny,
            h,
            floor: -z,
            cells: if raster {
                vec![-z; (nx * ny) as usize]
            } else {
                vec![]
            },
            work: 0,
            input: vec![[0.; 9]; BATCH],
            cutter: None,
            queries: 0,
        });
        g.input.as_mut_ptr()
    })
}

#[no_mangle]
pub extern "C" fn parallel_grid_append(count: usize) -> bool {
    GRID.with_borrow_mut(|state| {
        let g = state.as_mut().unwrap();
        count <= BATCH && (0..count).all(|i| g.facet(g.input[i]))
    })
}

#[no_mangle]
pub extern "C" fn parallel_grid_cells() -> *const f64 {
    GRID.with_borrow(|state| state.as_ref().unwrap().cells.as_ptr())
}

#[no_mangle]
pub extern "C" fn parallel_grid_tool(
    kind: u32,
    radius: f64,
    tip: f64,
    tangent: f64,
    join_z: f64,
    slope: f64,
    extra: f64,
    allowance: f64,
) {
    GRID.with_borrow_mut(|state| {
        state.as_mut().unwrap().cutter = Some((
            Tool {
                kind,
                radius,
                tip,
                tangent,
                join_z,
                slope,
            },
            extra,
            allowance,
        ));
    })
}

#[no_mangle]
pub extern "C" fn parallel_grid_height(x: f64, y: f64) -> f64 {
    GRID.with_borrow_mut(|state| state.as_mut().unwrap().height(x, y))
}
