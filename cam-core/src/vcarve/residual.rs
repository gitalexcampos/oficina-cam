//! Residual material is measured at the surface and at the depth-limited
//! floor. Rasterize variable-radius sweeps, then intersect with filled spans.
use super::{sq, with_carving, Pose, Region};

const VISITS: i64 = 40_000_000;

fn covers(a: Pose, b: Pose, r: f64, s: f64, x: f64, y: f64) -> bool {
    let (dx, dy, ax, ay, dr) = (b[0] - a[0], b[1] - a[1], x - a[0], y - a[1], s - r);
    let q = sq(dx) + sq(dy) - sq(dr);
    let at = |t: f64| sq(ax - t * dx) + sq(ay - t * dy) - sq(r + t * dr);
    let t = if q > 0. {
        ((ax * dx + ay * dy + r * dr) / q).clamp(0., 1.)
    } else {
        0.
    };
    at(t).min(at(1.)) <= 0.
}

#[derive(Default)]
pub(super) struct Residual {
    x: f64,
    y: f64,
    h: f64,
    nx: usize,
    ny: usize,
    visits: i64,
    mask: Vec<u8>,
    spans: Vec<[f64; 4]>,
}
const COVERED: u8 = 1;
const FLOOR: u8 = 2;
const WALL: u8 = 4;
impl Residual {
    fn paint(&mut self, bit: u8, a: Pose, b: Pose, r: f64, s: f64) -> bool {
        let radius = r.max(s);
        let lo = ((a[0].min(b[0]) - radius - self.x) / self.h)
            .floor()
            .max(0.) as i64;
        let hi = ((a[0].max(b[0]) + radius - self.x) / self.h)
            .floor()
            .min((self.nx - 1) as f64) as i64;
        let bot = ((a[1].min(b[1]) - radius - self.y) / self.h)
            .floor()
            .max(0.) as i64;
        let top = ((a[1].max(b[1]) + radius - self.y) / self.h)
            .floor()
            .min((self.ny - 1) as f64) as i64;
        self.visits += (hi - lo + 1) * (top - bot + 1);
        if self.visits > VISITS {
            return false;
        }
        for j in bot..=top {
            let y = self.y + (j as f64 + 0.5) * self.h;
            for k in lo..=hi {
                let idx = j as usize * self.nx + k as usize;
                if self.mask[idx] & bit == 0
                    && covers(a, b, r, s, self.x + (k as f64 + 0.5) * self.h, y)
                {
                    self.mask[idx] |= bit;
                }
            }
        }
        true
    }
    fn emit(&mut self, g: &Region) {
        self.spans.clear();
        let mut intersections = Vec::new();
        for j in 0..self.ny {
            let y = self.y + (j as f64 + 0.5) * self.h;
            intersections.clear();
            for e in &g.edges {
                if (e.a[1] > y) != (e.b[1] > y) {
                    intersections.push(e.a[0] + (y - e.a[1]) * e.dx / e.dy);
                }
            }
            intersections.sort_unstable_by(f64::total_cmp);
            for pair in intersections.chunks_exact(2) {
                let start = ((pair[0] - self.x) / self.h - 0.5).ceil().max(0.) as i64;
                let end = ((pair[1] - self.x) / self.h - 0.5)
                    .ceil()
                    .min(self.nx as f64) as i64;
                let mut first = None;
                for k in start..=end {
                    let leftover = if k == end {
                        false
                    } else {
                        let flags = self.mask[j * self.nx + k as usize];
                        flags & COVERED == 0 || flags & (WALL | FLOOR) == 0
                    };
                    if leftover {
                        if first.is_none() {
                            first = Some(k);
                        }
                    } else if let Some(begin) = first.take() {
                        self.spans.push([
                            self.x + begin as f64 * self.h,
                            y - self.h / 2.,
                            self.x + k as f64 * self.h,
                            y + self.h / 2.,
                        ]);
                    }
                }
            }
        }
    }
}

#[no_mangle]
pub extern "C" fn vcarve_begin_map(x: f64, y: f64, h: f64, nx: usize, ny: usize) -> bool {
    with_carving(|c| {
        if nx == 0 || ny == 0 || nx > 181 || ny > 181 || !h.is_finite() || h < 0.025 {
            return false;
        }
        let g = c.region.as_ref().unwrap();
        let m = &mut c.map;
        m.x = x;
        m.y = y;
        m.h = h;
        m.nx = nx;
        m.ny = ny;
        m.visits = 0;
        m.mask.clear();
        m.mask.resize(nx * ny, 0);
        let r = g.radius(g.depth);
        for e in &g.edges {
            if !m.paint(WALL, [e.a[0], e.a[1], 0.], [e.b[0], e.b[1], 0.], r, r) {
                return false;
            }
        }
        true
    })
}
#[no_mangle]
pub extern "C" fn vcarve_paint(ax: f64, ay: f64, az: f64, bx: f64, by: f64, bz: f64) -> bool {
    with_carving(|c| {
        let g = c.region.as_ref().unwrap();
        let mut a = [ax, ay, az];
        let mut b = [bx, by, bz];
        if !c
            .map
            .paint(COVERED, a, b, g.radius(g.top - az), g.radius(g.top - bz))
        {
            return false;
        }
        let floor = g.top - g.depth + 0.002;
        if az > floor && bz > floor {
            return true;
        }
        if (az > floor) != (bz > floor) {
            let t = (floor - az) / (bz - az);
            let q = std::array::from_fn(|i| a[i] + (b[i] - a[i]) * t);
            if az > floor {
                a = q;
            } else {
                b = q;
            }
        }
        c.map
            .paint(FLOOR, a, b, g.radius(floor - a[2]), g.radius(floor - b[2]))
    })
}
#[no_mangle]
pub extern "C" fn vcarve_spans() -> usize {
    with_carving(|c| {
        c.map.emit(c.region.as_ref().unwrap());
        c.map.spans.len()
    })
}
#[no_mangle]
pub extern "C" fn vcarve_output() -> *const f64 {
    with_carving(|c| c.map.spans.as_ptr().cast())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn swept_disk_follows_depth_change() {
        let (a, b) = ([0., 0., 0.], [3., 0., -1.]);
        assert!(!covers(a, b, 0., 1., 0., 0.1));
        assert!(covers(a, b, 0., 1., 1.5, 0.5));
        assert!(covers(a, b, 0., 1., 3., 1.));
        assert!(!covers(a, b, 0., 1., 3., 1.01));
    }
}

#[cfg(feature = "rust-kernels")]
pub mod bridge;
