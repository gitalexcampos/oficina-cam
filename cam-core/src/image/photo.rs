use super::image;

const INF: f64 = f64::INFINITY;
fn valid(w: usize, h: usize) -> bool {
    (2..=512).contains(&w) && (2..=512).contains(&h)
}

// Distance to alpha-zero rectangles, including the half-cell edges.
#[no_mangle]
pub extern "C" fn image_photo_mask(
    cols: usize,
    rows: usize,
    dx: f64,
    dy: f64,
    guard: f64,
    slope: f64,
    z_margin: f64,
) -> i32 {
    image(|s| {
        if !valid(cols, rows) || s.bytes.len() != cols * rows * 2 {
            return -1;
        }
        s.limits.clear();
        if !s.bytes.chunks_exact(2).any(|v| v[1] == 0) {
            return 0;
        }
        let d = &mut s.limits;
        d.resize(cols * rows, 0.);
        for y in 0..rows {
            let mut last = -INF;
            for x in 0..cols {
                let i = y * cols + x;
                if s.bytes[2 * i + 1] == 0 {
                    last = x as f64;
                }
                let a = (x as f64 - last - 0.5).max(0.) * dx;
                d[i] = a * a;
            }
            last = INF;
            for x in (0..cols).rev() {
                let i = y * cols + x;
                if s.bytes[2 * i + 1] == 0 {
                    last = x as f64;
                }
                let a = (last - x as f64 - 0.5).max(0.) * dx;
                d[i] = d[i].min(a * a);
            }
        }
        let n = 2 * rows - 1;
        let scale = (dy / 2.) * (dy / 2.);
        let mut cost = vec![0.; n];
        let mut site = vec![0usize; n];
        let mut begin = vec![0.; n];
        for x in 0..cols {
            let mut count = 0;
            for j in 0..n {
                let i = (j >> 1) * cols + x;
                cost[j] = if j % 2 == 1 {
                    d[i].min(d[i + cols])
                } else {
                    d[i]
                };
                if !cost[j].is_finite() {
                    continue;
                }
                let mut cross = -INF;
                while count > 0 {
                    let k = site[count - 1];
                    cross =
                        (j + k) as f64 / 2. + (cost[j] - cost[k]) / (2. * scale * (j - k) as f64);
                    if cross > begin[count - 1] {
                        break;
                    }
                    count -= 1;
                }
                site[count] = j;
                begin[count] = if count == 0 { -INF } else { cross };
                count += 1;
            }
            let mut k = 0;
            for y in 0..rows {
                while k + 1 < count && begin[k + 1] <= (2 * y) as f64 {
                    k += 1;
                }
                let j = site[k];
                let t = (2 * y) as f64 - j as f64;
                let dist = (cost[j] + scale * (t * t)).sqrt();
                d[y * cols + x] = ((dist - guard) / slope - z_margin).max(0.);
            }
        }
        1
    })
}

// Never let the blur sample through a transparent run. The host provides the
// exact Math.exp coefficients, so the original threshold decisions survive.
fn smooth(
    src: &[f64],
    bytes: &[u8],
    cols: usize,
    rows: usize,
    vertical: bool,
    weights: &[f64],
) -> Vec<f64> {
    let (length, count, stride) = if vertical {
        (rows, cols, cols)
    } else {
        (cols, rows, 1)
    };
    let mut dst = vec![0.; src.len()];
    let window = weights.len() as isize - 1;
    for line in 0..count {
        let base = if vertical { line } else { line * cols };
        let mut x = 0;
        while x < length {
            if bytes[(base + x * stride) * 2 + 1] == 0 {
                x += 1;
                continue;
            }
            let start = x;
            while x < length && bytes[(base + x * stride) * 2 + 1] != 0 {
                x += 1;
            }
            let end = x - 1;
            for q in start..=end {
                let (mut sum, mut total) = (0., 0.);
                for d in -window..=window {
                    let j = base
                        + (q as isize + d).clamp(start as isize, end as isize) as usize * stride;
                    let factor = weights[d.unsigned_abs()] * bytes[2 * j + 1] as f64;
                    sum += src[j] * factor;
                    total += factor;
                }
                dst[base + q * stride] = sum / total;
            }
        }
    }
    dst
}

#[no_mangle]
pub extern "C" fn image_photo_depth(
    cols: usize,
    rows: usize,
    depth: f64,
    contrast: f64,
    invert: bool,
    mode: u32,
    spacing: f64,
    coverage: f64,
    slope: f64,
    tip: f64,
    minimum: f64,
    wx: usize,
    wy: usize,
    fx: usize,
    fy: usize,
) -> i32 {
    image(|s| {
        if !valid(cols, rows)
            || s.bytes.len() != 2 * cols * rows
            || [wx, wy, fx, fy].iter().any(|&v| v > 513)
            || wx + wy + fx + fy != s.weights.len()
            || (!s.limits.is_empty() && s.limits.len() != cols * rows)
        {
            return -1;
        }
        let bytes = &s.bytes;
        let ink = &mut s.values;
        ink.resize(cols * rows, 0.);
        for (i, out) in ink.iter_mut().enumerate() {
            let y = bytes[2 * i] as f64 / 255.;
            *out = if mode == 0 {
                let tone = (0.5 + (y - 0.5) * contrast).clamp(0., 1.);
                depth * (if invert { tone } else { 1. - tone }) * bytes[2 * i + 1] as f64 / 255.
            } else {
                (0.5 + ((if invert { y } else { 1. - y }) - 0.5) * contrast).clamp(0., 1.)
            };
        }
        if mode == 0 {
            return 0;
        }
        let mut cursor = 0;
        let mut blur = |source: &[f64], x: usize, y: usize| {
            let mut result = None;
            for (vertical, n) in [(false, x), (true, y)] {
                if n != 0 {
                    result = Some(smooth(
                        result.as_deref().unwrap_or(source),
                        bytes,
                        cols,
                        rows,
                        vertical,
                        &s.weights[cursor..cursor + n],
                    ));
                    cursor += n;
                }
            }
            result
        };
        let a = blur(ink, wx, wy);
        let b = blur(a.as_deref().unwrap_or(ink), fx, fy);
        let bend = (1. / 3_f64).min(1. - coverage);
        let gain = coverage / (1. - bend);
        let mut protected = 0;
        for (i, v) in ink.iter_mut().enumerate() {
            let alpha = bytes[2 * i + 1];
            let near = a.as_ref().map_or(*v, |src| src[i]);
            let far = b.as_ref().map_or(near, |src| src[i]);
            let edge = (0.23 * (near - far)).clamp(-0.048, 0.048);
            let tone = (near + edge).clamp(0., 1.);
            if alpha == 0 || *v == 0. || tone <= 1e-12 || (mode == 2 && tone < 0.095 && far < 0.12)
            {
                *v = 0.;
                continue;
            }
            let width = spacing * gain * tone * (1. - bend * tone * tone);
            let z = minimum.max(depth.min((width - tip) / slope)) * alpha as f64 / 255.;
            *v = if let Some(&limit) = s.limits.get(i) {
                if z > limit {
                    protected += 1
                }
                limit.min(z)
            } else {
                z
            };
        }
        protected
    })
}

struct Grid<'a> {
    cols: usize,
    rows: usize,
    width: f64,
    height: f64,
    depths: &'a [f64],
    mask: bool,
}

impl Grid<'_> {
    fn uv(&self, [x, y]: [f64; 2]) -> [f64; 2] {
        [
            x * (self.cols - 1) as f64 / self.width,
            (1. - y / self.height) * (self.rows - 1) as f64,
        ]
    }
    fn masked(&self, p: [f64; 2]) -> bool {
        let [u, v] = self.uv(p);
        self.depths[v.round() as usize * self.cols + u.round() as usize] == 0.
    }
    fn at(&self, p: [f64; 2]) -> f64 {
        let [u, v] = self.uv(p);
        let u = u.max(0.).min((self.cols - 1) as f64);
        let v = v.max(0.).min((self.rows - 1) as f64);
        let i = (u as usize).min(self.cols - 2);
        let j = (v as usize).min(self.rows - 2);
        let a = u - i as f64;
        let b = v - j as f64;
        let k = j * self.cols + i;
        let d = self.depths;
        (1. - b) * ((1. - a) * d[k] + a * d[k + 1])
            + b * ((1. - a) * d[k + self.cols] + a * d[k + self.cols + 1])
    }
}

struct Scan<'a> {
    grid: Grid<'a>,
    start: [f64; 2],
    axis: [f64; 2],
    tol: f64,
    anchor: Option<[f64; 2]>,
    last: [f64; 2],
    min_slope: f64,
    max_slope: f64,
    row: Vec<[f64; 3]>,
    output: &'a mut Vec<f64>,
    points: usize,
    peak: f64,
    work: usize,
    round_z: bool,
    top: f64,
    zero: f64,
}

impl Scan<'_> {
    fn xy(&self, t: f64) -> [f64; 2] {
        [
            self.start[0] + self.axis[0] * t,
            self.start[1] + self.axis[1] * t,
        ]
    }
    fn push(&mut self, [t, z]: [f64; 2]) {
        let [x, y] = self.xy(t);
        self.row.push([x, y, -z]);
    }
    fn finish(&mut self) -> Result<(), i32> {
        if let Some(a) = self.anchor {
            if a[0] != self.last[0] {
                self.push(self.last)
            }
        }
        if self.row.len() > 1 {
            self.points += self.row.len();
            if self.points > 200000 {
                return Err(-1);
            }
            let mut cut = !self.round_z;
            if self.round_z {
                for p in &mut self.row {
                    p[2] =
                        self.zero + ((self.top + p[2] - self.zero) * 1000. - 1e-8).ceil() / 1000.;
                    if p[2] < self.top - 1e-10 {
                        self.peak = self.peak.max(self.top - p[2]);
                        cut = true;
                    }
                }
            }
            if cut {
                self.output.push(self.row.len() as f64);
                for p in &self.row {
                    self.output.extend(p);
                }
            }
        }
        self.row.clear();
        self.anchor = None;
        self.min_slope = -INF;
        self.max_slope = INF;
        Ok(())
    }
    fn append(&mut self, t: f64, z: f64) {
        if !self.round_z {
            self.peak = self.peak.max(z)
        }
        let Some(anchor) = self.anchor else {
            self.last = [t, z];
            self.anchor = Some(self.last);
            self.push(self.last);
            return;
        };
        let mut distance = (t - anchor[0]).abs();
        let mut slope = (z - anchor[1]) / distance;
        if slope < self.min_slope || slope > self.max_slope {
            self.push(self.last);
            self.anchor = Some(self.last);
            distance = (t - self.last[0]).abs();
            slope = (z - self.last[1]) / distance;
            self.min_slope = -INF;
            self.max_slope = INF;
        }
        let delta = self.tol / (2. * distance);
        self.min_slope = self.min_slope.max(slope - delta);
        self.max_slope = self.max_slope.min(slope + delta);
        self.last = [t, z];
    }
    fn interval(&mut self, a: f64, b: f64, za: f64, zb: f64) -> Result<(), i32> {
        self.work += 1;
        if self.work > 1_500_000 {
            return Err(-2);
        }
        let mid = (a + b) / 2.;
        let p = self.xy(mid);
        if self.grid.mask && self.grid.masked(p) {
            return self.finish();
        }
        let zm = self.grid.at(p);
        // Along a chord through one pixel, bilinear depth is quadratic.
        if (zm - (za + zb) / 2.).abs() > self.tol / 2. || (za == 0. && zb == 0. && zm > 0.0005) {
            self.interval(a, mid, za, zm)?;
            return self.interval(mid, b, zm, zb);
        }
        if za.max(zm).max(zb) < 0.0005 {
            return self.finish();
        }
        if self.anchor.is_none() {
            self.append(a, za);
        }
        self.append(b, zb);
        Ok(())
    }

    fn run(&mut self, half: i32, spacing: f64, r: f64) -> Result<(), i32> {
        let (w, h) = (self.grid.width, self.grid.height);
        let [dx, dy] = self.axis;
        let mut knots = Vec::new();
        for k in -half..=half {
            self.start = [
                w / 2. - dy * k as f64 * spacing,
                h / 2. + dx * k as f64 * spacing,
            ];
            let axes = [
                (self.start[0], dx, w, self.grid.cols),
                (self.start[1], dy, h, self.grid.rows),
            ];
            let (mut lo, mut hi) = (-INF, INF);
            for (c, d, size, _) in axes {
                if d.abs() < 1e-12 {
                    if c < r - 1e-9 || c > size - r + 1e-9 {
                        hi = -INF
                    }
                    continue;
                }
                let a = (r - c) / d;
                let b = (size - r - c) / d;
                lo = lo.max(a.min(b));
                hi = hi.min(a.max(b));
            }
            if hi - lo < 0.001 {
                continue;
            }
            knots.clear();
            knots.extend([lo, hi]);
            for (c, d, size, n) in axes {
                if d.abs() < 1e-12 {
                    continue;
                }
                // Use half-cell breaks as well as lattice vertices when masked.
                for j in 1..n - 1 {
                    let t = (j as f64 * size / (n - 1) as f64 - c) / d;
                    if t > lo && t < hi {
                        knots.push(t);
                    }
                }
                if self.grid.mask {
                    for j in 0..n - 1 {
                        let t = ((j as f64 + 0.5) * size / (n - 1) as f64 - c) / d;
                        if t > lo && t < hi {
                            knots.push(t);
                        }
                    }
                }
            }
            knots.sort_unstable_by(|a, b| a.total_cmp(b));
            if k % 2 != 0 {
                knots.reverse();
            }
            for pair in knots.windows(2) {
                let (a, b) = (pair[0], pair[1]);
                if (a - b).abs() > 1e-10 {
                    self.interval(a, b, self.grid.at(self.xy(a)), self.grid.at(self.xy(b)))?;
                }
            }
            self.finish()?;
        }
        Ok(())
    }
}
#[no_mangle]
pub extern "C" fn image_photo_paths(
    cols: usize,
    rows: usize,
    width: f64,
    height: f64,
    r: f64,
    dx: f64,
    dy: f64,
    spacing: f64,
    half: i32,
    tol: f64,
    round_z: bool,
    top: f64,
    zero: f64,
) -> i32 {
    image(|s| {
        if !valid(cols, rows)
            || s.values.len() != cols * rows
            || !(0..2500).contains(&half)
            || tol <= 0.
        {
            return -2;
        }
        s.result.clear();
        s.result.push(0.);
        let grid = Grid {
            cols,
            rows,
            width,
            height,
            depths: &s.values,
            mask: s.values.contains(&0.),
        };
        let mut scan = Scan {
            grid,
            start: [0.; 2],
            axis: [dx, dy],
            tol,
            anchor: None,
            last: [0.; 2],
            min_slope: -INF,
            max_slope: INF,
            row: Vec::new(),
            output: &mut s.result,
            points: 0,
            peak: 0.,
            work: 0,
            round_z,
            top,
            zero,
        };
        if let Err(code) = scan.run(half, spacing, r) {
            return code;
        }
        scan.output[0] = scan.peak;
        scan.output.len() as i32
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn transparent_gap_splits_horizontal_scan() {
        image(|s| s.values = vec![1., 1., 0., 1., 1., 1., 1., 0., 1., 1.]);
        let n = image_photo_paths(5, 2, 8., 2., 0.1, 1., 0., 1., 0, 0.005, false, 0., 0.);
        assert_eq!(n, 21);
        image(|s| {
            assert_eq!(s.result[8], 3.);
            assert_eq!(s.result[12], 5.);
        });
    }
}
