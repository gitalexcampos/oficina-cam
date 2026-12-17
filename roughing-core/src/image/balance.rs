//! Stream the multiscale relief filters in source row order. Prefix sums
//! start at the first row of the image, even across strip boundaries.
//! Only the horizontal means (f32) and their vertical prefix sums (f64)
//! needed by the current window are kept, independent of image height.
use super::{dimensions, image};

struct Blur {
    radius: usize,
    width: usize,
    height: usize,
    next: usize,
    prefix: Vec<f64>,
    sums: Vec<f64>,
    first: Vec<f32>,
    last: Vec<f32>,
    row: Vec<f32>,
}

impl Blur {
    fn new(w: usize, h: usize, r: usize) -> Self {
        Self {
            width: w,
            height: h,
            radius: r,
            next: 0,
            prefix: vec![0.; (2 * r + 2) * w],
            sums: vec![0.; w + 1],
            first: vec![0.; w],
            last: vec![0.; w],
            row: vec![0.; w],
        }
    }
    fn offset(&self, y: usize) -> usize {
        y % (2 * self.radius + 2) * self.width
    }
    fn push<T: Copy + Into<f64>>(&mut self, line: &[T]) {
        let (r, w) = (self.radius, self.width);
        let before = self.offset(self.next);
        let after = self.offset(self.next + 1);
        for (i, &v) in line.iter().enumerate() {
            self.sums[i + 1] = self.sums[i] + v.into();
        }
        for x in 0..w {
            let start = x.saturating_sub(r);
            let end = (x + r + 1).min(w);
            let mut sum = self.sums[end] - self.sums[start];
            sum += (start + r - x) as f64 * line[0].into();
            sum += (x + r + 1 - end) as f64 * line[w - 1].into();
            let value = (sum / (2 * r + 1) as f64) as f32;
            self.last[x] = value;
            self.prefix[after + x] = self.prefix[before + x] + value as f64;
        }
        if self.next == 0 {
            self.first.copy_from_slice(&self.last);
        }
        self.next += 1;
    }
    fn needed(&self, y: usize) -> bool {
        self.next < (y + self.radius + 1).min(self.height)
    }
    fn output(&mut self, y: usize) -> &[f32] {
        let r = self.radius;
        let start = y.saturating_sub(r);
        let end = (y + r + 1).min(self.height);
        let a = self.offset(start);
        let b = self.offset(end);
        for x in 0..self.width {
            let mut sum = self.prefix[b + x] - self.prefix[a + x];
            sum += (start + r - y) as f64 * self.first[x] as f64;
            sum += (y + r + 1 - end) as f64 * self.last[x] as f64;
            self.row[x] = (sum / (2 * r + 1) as f64) as f32;
        }
        &self.row
    }
}

// The earlier scales feed both the next blur and the final detail pass.
// Retain only rows awaiting the last, widest shape window.
struct Rows {
    data: Vec<f32>,
    width: usize,
    count: usize,
}
impl Rows {
    fn new(width: usize, count: usize) -> Self {
        Self {
            width,
            count,
            data: vec![0.; width * count],
        }
    }
    fn put(&mut self, y: usize, row: &[f32]) {
        let start = (y % self.count) * self.width;
        self.data[start..start + self.width].copy_from_slice(row);
    }
    fn get(&self, y: usize) -> &[f32] {
        let start = (y % self.count) * self.width;
        &self.data[start..start + self.width]
    }
}

#[no_mangle]
pub extern "C" fn image_balance(w: usize, h: usize) -> bool {
    image(|s| {
        if !dimensions(w, h) || s.values.len() != w * h || s.bytes.len() != w * h * 4 {
            return false;
        }
        let radius = |f: f64| ((w.max(h) as f64 * f).round() as usize).max(1);
        let (fine, medium, wide) = (radius(0.001), radius(0.003), radius(0.012));
        let mut filter = Blur::new(w, h, fine);
        let mut local_x = Blur::new(w, h, medium);
        let mut local_y = Blur::new(w, h, medium);
        let mut shape_x = Blur::new(w, h, wide);
        let mut shape_y = Blur::new(w, h, wide);
        let mut structure = Blur::new(w, h, radius(0.006));
        let mut color = Blur::new(w, h, radius(0.008));
        let mut filtered = Rows::new(w, 1 + 2 * (medium + wide));
        let mut local = Rows::new(w, 1 + 2 * wide);
        let mut scratch = vec![0_f32; w];
        s.result.resize(w * h, 0.);
        // Each stage emits one row after receiving the radius of lookahead.
        // Flush the final rows by repeating the true edge of each input.
        for tick in 0..h + fine + 2 * medium + 2 * wide {
            if tick < h {
                filter.push(&s.values[tick * w..(tick + 1) * w]);
            }
            let Some(y) = tick.checked_sub(fine) else {
                continue;
            };
            if y < h {
                let row = filter.output(y);
                filtered.put(y, row);
                local_x.push(row);
            }
            let Some(y) = y.checked_sub(medium) else {
                continue;
            };
            if y < h {
                local_y.push(local_x.output(y));
            }
            let Some(y) = y.checked_sub(medium) else {
                continue;
            };
            if y < h {
                let row = local_y.output(y);
                local.put(y, row);
                shape_x.push(row);
            }
            let Some(y) = y.checked_sub(wide) else {
                continue;
            };
            if y < h {
                shape_y.push(shape_x.output(y));
            }
            let Some(y) = y.checked_sub(wide) else {
                continue;
            };
            while structure.needed(y) {
                let a = filtered.get(structure.next);
                let b = local.get(structure.next);
                for x in 0..w {
                    scratch[x] = (a[x] as f64 - b[x] as f64).abs().min(0.2) as f32;
                }
                structure.push(&scratch);
            }
            while color.needed(y) {
                let offset = color.next * w * 4;
                for (x, rgba) in s.bytes[offset..offset + 4 * w].chunks_exact(4).enumerate() {
                    let max = rgba[0].max(rgba[1]).max(rgba[2]);
                    let min = rgba[0].min(rgba[1]).min(rgba[2]);
                    scratch[x] = ((max - min) as f64 / 255.) as f32;
                }
                color.push(&scratch);
            }
            let (color, structure, shape) =
                (color.output(y), structure.output(y), shape_y.output(y));
            let (a, b) = (filtered.get(y), local.get(y));
            // Keep Math.tanh in the host for exact agreement at f32 ties.
            for x in 0..w {
                let i = y * w + x;
                let pigment = ((color[x] as f64 - 0.12) / 0.42).clamp(0., 1.);
                let texture = (structure[x] as f64 / 0.04).clamp(0., 1.);
                let detail = (0.35 + 0.65 * texture) * (1. - 0.90 * pigment);
                let filtered = a[x] as f64;
                let local = b[x] as f64;
                let body = local + (shape[x] as f64 - local) * (0.08 + pigment * 0.42);
                let accent = (0.28 + 0.64 * detail) * (filtered - local)
                    + 0.50 * detail * (s.values[i] - filtered);
                s.result[i] = accent * 5.;
                s.values[i] = body;
            }
        }
        true
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn stream_matches_full_frame_at_edges_and_after_wrap() {
        for (w, h, r) in [(1, 1, 5), (7, 3, 4), (31, 101, 3)] {
            let src: Vec<_> = (0..w * h).map(|i| ((i * 27) % 127) as f64 / 127.).collect();
            let target = super::super::relief::soften(&src, w, h, r, r, true);
            let mut blur = Blur::new(w, h, r);
            for y in 0..h {
                while blur.needed(y) {
                    let i = blur.next * w;
                    blur.push(&src[i..i + w]);
                }
                assert_eq!(blur.output(y), &target[y * w..(y + 1) * w]);
            }
        }
    }
}
