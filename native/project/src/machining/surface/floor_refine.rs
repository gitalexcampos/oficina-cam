//! Local projection, simplification and adaptive chord test. This subset
//! requires an actual failed refinement before taking the smoothed front.
use super::*;

impl Level<'_> {
    fn project(&mut self, p: XY, target: f64) -> Checked<Option<XY>> {
        self.stats.projected += 1;
        let mut v = p;
        for _ in 0..12 {
            let (d, near) = self.point(v)?;
            if d < 1e-10 {
                return Ok(None);
            }
            if (d - target).abs() <= 0.0005_f64.max(self.tol / 32.) {
                return Ok(Some(v));
            }
            let t = target / d;
            v = mix(near, v, t);
            if dist(v, p) > (4. * self.g.h).max(2. * self.tol) {
                return Ok(None);
            }
        }
        Ok(((self.point(v)?.0 - target).abs() <= self.tol / 8.).then_some(v))
    }

    fn chord(&mut self, a: XY, b: XY, target: f64, depth: u32) -> Checked<bool> {
        let Some(m) = self.project([(a[0] + b[0]) / 2., (a[1] + b[1]) / 2.], target)? else {
            return Ok(false);
        };
        let error = gap(m, a, b);
        let near = self.segment(a, b)?;
        if error > self.tol / 2. || near < target - self.tol / 2. - 0.0005 {
            if depth >= 16 || dist(a, b) < 0.001 {
                return Ok(false);
            }
            self.stats.divisions += 1;
            return Ok(self.chord(a, m, target, depth + 1)? && self.chord(m, b, target, depth + 1)?);
        }
        self.stats.error = self.stats.error.max(error);
        Ok(true)
    }

    pub(super) fn refined(&mut self, source: &[XY], target: f64) -> Checked<bool> {
        let mut points = Vec::new();
        for &p in source {
            let Some(v) = self.project(p, target)? else {
                return Ok(false);
            };
            if points.last().is_none_or(|q| dist(*q, v) > 1e-8) {
                points.push(v);
            }
        }
        if points.len() < 2 {
            return Ok(false);
        }
        if dist(points[0], *points.last().unwrap()) > 1e-8 {
            points.push(points[0]);
        } else {
            *points.last_mut().unwrap() = points[0];
        }
        let n = points.len() - 1;
        let mut keep = vec![false; n + 1];
        keep[0] = true;
        keep[n] = true;
        let mut stack = vec![(0, n)];
        while let Some((a, b)) = stack.pop() {
            check(self.cancelled)?;
            let mut maximum = self.tol / 4.;
            let mut index = None;
            for i in a + 1..b {
                let d = gap(points[i], points[a], points[b]);
                if d > maximum {
                    maximum = d;
                    index = Some(i);
                }
            }
            if let Some(i) = index {
                keep[i] = true;
                stack.push((a, i));
                stack.push((i, b));
            }
        }
        let reduced: Vec<_> = points
            .iter()
            .zip(keep)
            .filter_map(|(&p, k)| k.then_some(p))
            .collect();
        self.stats.simplified += points.len() - reduced.len();
        for w in reduced.windows(2) {
            if !self.chord(w[0], w[1], target, 0)? {
                return Ok(false);
            }
        }
        Ok(true)
    }

    pub(super) fn smooth(&self, source: &[XY]) -> Checked<Vec<XY>> {
        let mut lengths = vec![0.];
        for pair in source.windows(2) {
            let d = dist(pair[0], pair[1]);
            if d <= 1e-12 {
                return Err(OUTSIDE.into());
            }
            lengths.push(lengths.last().unwrap() + d);
        }
        let total = *lengths.last().unwrap();
        let count = (total / self.g.h.min(0.4)).ceil().max(3.) as usize;
        if count > 2048 {
            return Err(OUTSIDE.into());
        }
        let mut edge = 1;
        let mut samples = Vec::new();
        for i in 0..count {
            let d = i as f64 * total / count as f64;
            while edge < source.len() - 1 && lengths[edge] < d {
                edge += 1;
            }
            let t = (d - lengths[edge - 1]) / (lengths[edge] - lengths[edge - 1]);
            samples.push(mix(source[edge - 1], source[edge], t));
        }
        let radius =
            ((count - 1) / 2).min((self.r * 0.5 / (total / count as f64)).floor() as usize);
        if radius > 0 {
            let mut prefix = vec![[0.; 2]];
            for p in samples.iter().cycle().take(3 * count) {
                let prev = *prefix.last().unwrap();
                prefix.push([prev[0] + p[0], prev[1] + p[1]]);
            }
            for (i, p) in samples.iter_mut().enumerate() {
                let lo = i + count - radius;
                let hi = i + count + radius + 1;
                *p = sub(prefix[hi], prefix[lo]).map(|v| v / (hi - lo) as f64);
            }
        }
        samples.push(samples[0]);
        Ok(samples)
    }
}
