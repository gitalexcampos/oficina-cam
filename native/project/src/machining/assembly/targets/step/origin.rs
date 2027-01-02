//! P17. Re-identify a saved STEP origin. Work only with analytic geometry
//! on the current body's face loops. A display polyline is not evidence.
use super::*;
use std::collections::{HashMap, HashSet};

fn same(values: &Value, expected: &[f64]) -> bool {
    values.as_array().is_some_and(|items| {
        items.len() == expected.len()
            && items
                .iter()
                .zip(expected)
                .all(|(a, b)| a.as_f64().is_some_and(|v| (v - b).abs() <= 1e-6))
    })
}

impl<'a> Reader<'a> {
    // A repeated curve traversed in opposite directions on one face is
    // a parametric seam, even when exported as a plain LINE.
    fn origin_edges(&self) -> HashSet<&'a str> {
        let mut ids = HashSet::new();
        let mut seams = HashSet::new();
        for face in self.records.values().filter(|r| r.tag == "ADVANCED_FACE") {
            let mut directions = HashMap::new();
            let Some(bounds) = face.args.get(1) else {
                continue;
            };
            for id in part21::refs(bounds) {
                let Some(bound) = self.records.get(id) else {
                    continue;
                };
                if !matches!(bound.tag, "FACE_BOUND" | "FACE_OUTER_BOUND") {
                    continue;
                }
                if let Some(edges) = bound
                    .args
                    .get(1)
                    .and_then(|k| part21::loop_edges(&self.records, k))
                {
                    for (id, reverse) in edges {
                        if directions
                            .insert(id, reverse)
                            .is_some_and(|old| old != reverse)
                        {
                            seams.insert(id);
                        }
                        ids.insert(id);
                    }
                }
            }
        }
        ids.retain(|id| {
            !seams.contains(id)
                && self.records.get(id).is_some_and(|e| {
                    e.tag == "EDGE_CURVE"
                        && e.args
                            .get(3)
                            .and_then(|k| self.records.get(k))
                            .is_some_and(|curve| curve.tag != "SEAM_CURVE")
                })
        });
        ids
    }

    fn in_model(&self, p: Point) -> bool {
        let low = [0., 0., -self.size[2]];
        let high = [self.size[0], self.size[1], 0.];
        (0..3).all(|i| p[i].is_finite() && p[i] >= low[i] - 0.06 && p[i] <= high[i] + 0.06)
    }

    pub(in crate::machining::assembly::targets) fn origin_mark(&self, saved: &Value) -> Option<()> {
        let kind = saved["kind"].as_str()?;
        let id = saved["key"].as_str()?;
        let reference = &saved["point"];
        let support = &saved["support"];
        let ids = self.origin_edges();
        if kind == "vertex" {
            let incident = ids.iter().any(|key| {
                let e = &self.records[key].args;
                e.len() >= 3 && e[1] != e[2] && (e[1] == id || e[2] == id)
            });
            let p = self.map(self.vertex(id)?);
            return (incident && self.in_model(p) && same(reference, &p) && same(support, &[]))
                .then_some(());
        }
        if !ids.contains(id) {
            return None;
        }
        let edge = &self.records.get(id)?.args;
        let (first, last) = (*edge.get(1)?, *edge.get(2)?);
        let (a, b) = (self.vertex(first)?, self.vertex(last)?);
        let mut curve = self.records.get(*edge.get(3)?)?;
        if curve.tag == "SURFACE_CURVE" {
            curve = self.records.get(*curve.args.get(1)?)?;
        }
        if curve.tag == "LINE" {
            let (a, b) = (self.map(a), self.map(b));
            let p = std::array::from_fn(|i| (a[i] + b[i]) / 2.);
            let line = [a[0], a[1], a[2], b[0], b[1], b[2]];
            return (kind == "midpoint"
                && self.in_model(p)
                && same(reference, &p)
                && same(support, &line))
            .then_some(());
        }
        if curve.tag != "CIRCLE" {
            return None;
        }
        let sign = match *edge.get(4)? {
            ".T." => 1.,
            ".F." => -1.,
            _ => return None,
        };
        let Axes {
            center,
            normal,
            u,
            v,
        } = self.axes(curve.args.get(1)?)?;
        let radius = self.radius(curve.args.get(2)?)?;
        if radius > 10000. {
            return None;
        }
        let angle = |p: Point| {
            let d = sub(p, center);
            ((norm(d) - radius).abs() <= 0.005 && dot(d, normal).abs() <= 0.005)
                .then(|| atan2(dot(d, v), dot(d, u)))
        };
        let (alpha, beta) = (angle(a)?, angle(b)?);
        let full = first == last;
        let span = if full {
            TAU
        } else {
            ((sign * (beta - alpha) % TAU) + TAU) % TAU
        };
        if !span.is_finite() || span < 1e-7 {
            return None;
        }
        let c = self.map(center);
        if !same(support, &[c[0], c[1], c[2], radius]) {
            return None;
        }
        let at = |t: f64| {
            let (s, cos) = trig(t);
            self.map(std::array::from_fn(|i| {
                center[i] + radius * (cos * u[i] + s * v[i])
            }))
        };
        let p = match (kind, full) {
            ("circle", true) | ("arc", false) => c,
            ("midpoint", false) => at(alpha + sign * span / 2.),
            _ => return None,
        };
        if !same(reference, &p) {
            return None;
        }
        if self.in_model(p) {
            return Some(());
        }
        // Only an arc center may lie outside, and only if every sample of
        // the same guide used by originPoints is within the model bounds.
        let n = (span / 0.1).ceil() as usize;
        (kind == "arc"
            && (0..=n).all(|i| self.in_model(at(alpha + sign * span * i as f64 / n as f64))))
        .then_some(())
    }
}
