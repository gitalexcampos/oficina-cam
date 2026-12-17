use super::{dimensions, image};

#[no_mangle]
pub extern "C" fn image_gray(relief: bool, invert: bool) -> usize {
    image(|s| {
        let n = s.bytes.len() / 4;
        if relief {
            s.filtered.resize(n, 0.);
        } else {
            s.chunk.resize(n * 2, 0);
        }
        for (i, rgba) in s.bytes.chunks_exact(4).enumerate() {
            let light = 0.2126 * rgba[0] as f64 + 0.7152 * rgba[1] as f64 + 0.0722 * rgba[2] as f64;
            if relief {
                let tone = if invert { 255. - light } else { light };
                s.filtered[i] = (tone * rgba[3] as f64 / 65025.) as f32;
            } else {
                s.chunk[i] = light.round() as u8;
                s.chunk[n + i] = rgba[3];
            }
        }
        n
    })
}

fn average<T: Copy + Into<f64>>(
    data: &[T],
    w: usize,
    h: usize,
    r: usize,
    repeat: bool,
) -> Vec<f32> {
    let mut sums = vec![0.; w + 1];
    let mut output = vec![0.; data.len()];
    for (y, row) in data.chunks_exact(w).enumerate() {
        for x in 0..w {
            sums[x + 1] = sums[x] + row[x].into();
        }
        for x in 0..w {
            let a = x.saturating_sub(r);
            let b = (x + r + 1).min(w);
            let mut sum = sums[b] - sums[a];
            if repeat {
                sum += (a + r - x) as f64 * row[0].into();
                sum += (x + r + 1 - b) as f64 * row[w - 1].into();
            }
            let n = if repeat { 2 * r + 1 } else { b - a };
            output[x * h + y] = (sum / n as f64) as f32;
        }
    }
    output
}

pub(super) fn soften<T: Copy + Into<f64>>(
    data: &[T],
    w: usize,
    h: usize,
    rx: usize,
    ry: usize,
    repeat: bool,
) -> Vec<f32> {
    let a = average(data, w, h, rx, repeat);
    average(&a, h, w, ry, repeat)
}

#[no_mangle]
pub extern "C" fn image_blur(w: usize, h: usize, rx: usize, ry: usize) -> bool {
    image(|s| {
        if !dimensions(w, h) || s.values.len() != w * h || rx > 1_000_000_000 || ry > 1_000_000_000
        {
            return false;
        }
        s.filtered = soften(&s.values, w, h, rx, ry, false);
        true
    })
}

fn resample<T: Copy + Into<f64>>(data: &[T], w: usize, h: usize, cols: usize) -> Vec<f32> {
    let mut output = vec![0.; cols * h];
    let mut area = vec![0.; w + 1];
    let step = (w - 1) as f64 / (cols - 1) as f64;
    for (y, row) in data.chunks_exact(w).enumerate() {
        for x in 0..w {
            area[x + 1] = area[x] + row[x].into();
        }
        let (mut previous, mut left) = (0., 0.);
        for x in 0..cols {
            let right = if x == cols - 1 {
                w as f64
            } else {
                (x as f64 + 0.5) * step + 0.5
            };
            let pixel = right as usize;
            let mut integral = area[pixel];
            if pixel < w {
                integral += (right - pixel as f64) * row[pixel].into();
            }
            output[x * h + y] = ((integral - previous) / (right - left)) as f32;
            previous = integral;
            left = right;
        }
    }
    output
}

#[no_mangle]
pub extern "C" fn image_resample(w: usize, h: usize, cols: usize, rows: usize) -> bool {
    image(|s| {
        if !dimensions(w, h)
            || s.values.len() != w * h
            || !(2..=w).contains(&cols)
            || !(2..=h).contains(&rows)
        {
            return false;
        }
        let first = resample(&s.values, w, h, cols);
        s.filtered = resample(&first, h, cols, rows);
        true
    })
}

type Point = [f64; 3];
struct Model<'a> {
    values: &'a [f64],
    w: usize,
    h: usize,
    width: f64,
    height: f64,
    base: f64,
    relief: f64,
}
impl Model<'_> {
    fn vertex(&self, x: usize, y: usize) -> Point {
        [
            (self.width * x as f64 / (self.w - 1) as f64) as f32 as f64,
            (self.height * (1. - y as f64 / (self.h - 1) as f64)) as f32 as f64,
            (self.base + self.relief * self.values[y * self.w + x].clamp(0., 1.)) as f32 as f64,
        ]
    }
}

fn face(out: &mut Vec<u8>, a: Point, b: Point, c: Point) -> Result<(), ()> {
    let (x1, y1, z1) = (b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    let (x2, y2, z2) = (c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    let (nx, ny, nz) = (y1 * z2 - y2 * z1, z1 * x2 - z2 * x1, x1 * y2 - x2 * y1);
    let norm = (nx * nx + ny * ny + nz * nz).sqrt();
    if norm <= 0. {
        return Err(());
    }
    for p in [[nx / norm, ny / norm, nz / norm], a, b, c] {
        for coord in p {
            out.extend_from_slice(&(coord as f32).to_le_bytes());
        }
    }
    out.extend_from_slice(&[0, 0]);
    Ok(())
}
fn wall(out: &mut Vec<u8>, middle: Point, a: Point, b: Point) -> Result<(), ()> {
    let low_a = [a[0], a[1], 0.];
    let low_b = [b[0], b[1], 0.];
    face(out, low_a, low_b, b)?;
    face(out, b, a, low_a)?;
    face(out, low_a, middle, low_b)
}
fn strip(model: Model<'_>, first: usize, end: usize, out: &mut Vec<u8>) -> Result<(), ()> {
    let mid = [model.width / 2., model.height / 2., 0.];
    let last = model.w - 1;
    let mut above: Vec<_> = (0..model.w).map(|x| model.vertex(x, first)).collect();
    let mut below = vec![[0.; 3]; model.w];
    if first == 0 {
        for x in 1..=last {
            wall(out, mid, above[x], above[x - 1])?;
        }
    }
    for y in first + 1..=end {
        for (x, point) in below.iter_mut().enumerate() {
            *point = model.vertex(x, y);
        }
        wall(out, mid, above[0], below[0])?;
        wall(out, mid, below[last], above[last])?;
        for x in 1..=last {
            face(out, above[x - 1], below[x - 1], below[x])?;
            face(out, above[x - 1], below[x], above[x])?;
        }
        std::mem::swap(&mut above, &mut below);
    }
    if end == model.h - 1 {
        for x in 1..=last {
            wall(out, mid, above[x - 1], above[x])?;
        }
    }
    Ok(())
}

// Only a bounded strip is copied to the final ArrayBuffer per call.
#[no_mangle]
pub extern "C" fn image_stl(
    w: usize,
    h: usize,
    width: f64,
    height: f64,
    relief: f64,
    base: f64,
    first: usize,
    end: usize,
) -> usize {
    image(|s| {
        if !dimensions(w, h)
            || s.values.len() != w * h
            || first >= end
            || end >= h
            || end - first > 32
        {
            return 0;
        }
        let model = Model {
            values: &s.values,
            w,
            h,
            width,
            height,
            base,
            relief,
        };
        s.chunk.clear();
        if strip(model, first, end, &mut s.chunk).is_err() {
            return 0;
        }
        s.chunk.len()
    })
}

#[no_mangle]
pub extern "C" fn image_mesh(
    w: usize,
    h: usize,
    width: f64,
    height: f64,
    relief: f64,
    base: f64,
    invert: bool,
) -> f64 {
    image(|s| {
        if !(2..=257).contains(&w) || !(2..=257).contains(&h) || s.bytes.len() != w * h * 2 {
            return 0.;
        }
        let mut vertices = Vec::with_capacity(w * h);
        let mut peak = 0_f64;
        for (i, &tone) in s.bytes[..w * h].iter().enumerate() {
            let brightness = if invert { 255 - tone } else { tone };
            let depth = brightness as f64 * s.bytes[i + w * h] as f64 / 65025.;
            let z = base + relief * depth;
            peak = peak.max(z);
            vertices.push([
                width * (i % w) as f64 / (w - 1) as f64,
                height * (1. - (i / w) as f64 / (h - 1) as f64),
                z,
            ]);
        }
        for p in &mut vertices {
            p[2] -= peak;
        }
        let out = &mut s.result;
        out.clear();
        out.reserve((2 * (w + 2) * (h + 2) - 18) * 9);
        let mut triangle = |a: Point, b: Point, c: Point| {
            out.extend(a);
            out.extend(b);
            out.extend(c);
        };
        for row in 0..h - 1 {
            for col in 0..w - 1 {
                let i = row * w + col;
                triangle(vertices[i], vertices[i + w], vertices[i + w + 1]);
                triangle(vertices[i], vertices[i + w + 1], vertices[i + 1]);
            }
        }
        let center = [width / 2., height / 2., -peak];
        let mut wall = |i: usize, j: usize| {
            let (a, b) = (vertices[i], vertices[j]);
            let (low_a, low_b) = ([a[0], a[1], -peak], [b[0], b[1], -peak]);
            triangle(low_a, low_b, b);
            triangle(low_a, b, a);
            triangle(center, low_b, low_a);
        };
        for i in (h - 1) * w..w * h - 1 {
            wall(i, i + 1);
        }
        for y in (1..h).rev() {
            wall(y * w + w - 1, y * w - 1);
        }
        for x in (1..w).rev() {
            wall(x, x - 1);
        }
        for y in 0..h - 1 {
            wall(y * w, (y + 1) * w);
        }
        peak
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn mesh_preserves_peak_and_closed_skirt() {
        image(|s| s.bytes = vec![255, 0, 0, 255, 0, 255, 255, 255]);
        assert_eq!(image_mesh(2, 2, 10., 10., 2., 1., false), 3.);
        image(|s| {
            assert_eq!(s.result.len(), 14 * 9);
            assert_eq!(s.result[2], -2.);
        });
    }
    #[test]
    fn transposed_blur_keeps_uniform_values() {
        assert_eq!(soften(&[0.5; 15], 3, 5, 30, 40, true), vec![0.5; 15]);
    }
}
