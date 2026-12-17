use super::{cross, hypot, nearest, with_planar, Bounds, Edge, Triangle};

pub(super) fn distance([a, b]: Edge, [c, d]: Edge) -> f64 {
    let (ux, uy, vx, vy, qx, qy) = (
        b[0] - a[0],
        b[1] - a[1],
        d[0] - c[0],
        d[1] - c[1],
        c[0] - a[0],
        c[1] - a[1],
    );
    let det = cross(ux, uy, vx, vy);
    if det != 0. {
        let t = cross(qx, qy, vx, vy) / det;
        let u = cross(qx, qy, ux, uy) / det;
        if (0. ..=1.).contains(&t) && (0. ..=1.).contains(&u) {
            return 0.;
        }
    }
    nearest([a, b], c)
        .0
        .min(nearest([a, b], d).0)
        .min(nearest([c, d], a).0)
        .min(nearest([c, d], b).0)
}

// Open cell intersection. An interval of zero measure is only a touch.
pub(super) fn enters([a, b]: Edge, rect: Bounds) -> bool {
    let (mut lo, mut hi) = (0_f64, 1_f64);
    for (i, min, max) in [(0, rect.left, rect.right), (1, rect.bottom, rect.top)] {
        let d = b[i] - a[i];
        if d == 0. {
            if a[i] <= min || a[i] >= max {
                return false;
            }
            continue;
        }
        let (first, last) = ((min - a[i]) / d, (max - a[i]) / d);
        lo = lo.max(first.min(last));
        hi = hi.min(first.max(last));
        if lo >= hi {
            return false;
        }
    }
    lo < hi
}

// Portion of a directed edge covered on its right by a projected CCW facet.
// At a near-parallel seam only exact collinearity permits a negative midpoint.
fn covered([a, b]: Edge, t: Triangle) -> Option<[f64; 2]> {
    let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
    let (mut lo, mut hi) = (0_f64, 1_f64);
    for i in 0..3 {
        let (c, d) = (t[i], t[(i + 1) % 3]);
        let (ux, uy) = (d[0] - c[0], d[1] - c[1]);
        let v = cross(ux, uy, a[0] - c[0], a[1] - c[1]);
        let s = cross(ux, uy, dx, dy);
        let eps = 1e-11 * hypot(ux, uy).max(1.);
        if s.abs() <= eps {
            if v < -eps {
                return None;
            }
        } else if s > 0. {
            lo = lo.max(-v / s);
        } else {
            hi = hi.min(-v / s);
        }
        if hi - lo <= 1e-12 {
            return None;
        }
    }
    let (x, y) = (a[0] + dx * (lo + hi) / 2., a[1] + dy * (lo + hi) / 2.);
    for i in 0..3 {
        let (c, d) = (t[i], t[(i + 1) % 3]);
        let (ux, uy) = (d[0] - c[0], d[1] - c[1]);
        let v = cross(ux, uy, x - c[0], y - c[1]);
        let eps = 1e-10 * hypot(ux, uy).max(1.);
        if v < 0.
            && (cross(ux, uy, a[0] - c[0], a[1] - c[1]) != 0.
                || cross(ux, uy, b[0] - c[0], b[1] - c[1]) != 0.)
        {
            return None;
        }
        if v.abs() <= eps && cross(ux, uy, dy, -dx) <= eps {
            return None;
        }
    }
    Some([lo, hi])
}

#[no_mangle]
pub extern "C" fn planar_exposed(id: usize, side: usize, budget: u32) -> i32 {
    with_planar(|g| {
        let t = &g.triangles;
        let edge = [t.data[id][side], t.data[id][(side + 1) % 3]];
        g.intervals.clear();
        g.output.clear();
        let mut checks = 0;
        let complete = t.visit(t.root(), Bounds::points(&edge), 1e-10, true, &mut |other| {
            if id == other {
                return true;
            }
            checks += 1;
            if checks > budget {
                return false;
            }
            if let Some(hit) = covered(edge, t.data[other]) {
                g.intervals.push(hit);
            }
            true
        });
        if !complete {
            return -1;
        }
        g.info[2] = checks as f64;
        g.intervals.sort_by(|p, q| p[0].partial_cmp(&q[0]).unwrap());
        let mut cursor = 0_f64;
        for &[lo, hi] in &g.intervals {
            if lo > cursor + 1e-11 {
                g.output.extend([cursor, lo]);
            }
            cursor = cursor.max(hi);
            if cursor >= 1. - 1e-11 {
                break;
            }
        }
        if cursor < 1. - 1e-11 {
            g.output.extend([cursor, 1.]);
        }
        g.output.len() as i32
    })
}

// Check one loop edge in source order. Immediate neighbors are the only
// permitted shared endpoints. Return the number of candidate predicates
// with a negative sign for the first illegal crossing or tangency.
#[no_mangle]
pub extern "C" fn planar_validate(id: usize, next: usize, previous: usize) -> i32 {
    with_planar(|g| {
        let s = &g.edges;
        let mut checks = 0;
        let valid = s.visit(s.root(), s.bounds[id], 0., true, &mut |other| {
            if other <= id || other == next || other == previous {
                return true;
            }
            checks += 1;
            distance(s.data[id], s.data[other]) != 0.
        });
        if valid {
            checks
        } else {
            -checks
        }
    })
}

fn split([a, b]: Edge, [c, d]: Edge, epsilon: f64, mut add: impl FnMut(f64, f64)) {
    let (ax, ay, bx, by) = (b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]);
    let (al, bl) = (hypot(ax, ay), hypot(bx, by));
    if al <= epsilon || bl <= epsilon {
        return;
    }
    let (dx, dy) = (c[0] - a[0], c[1] - a[1]);
    let det = cross(ax, ay, bx, by);
    if det.abs() <= epsilon * al.min(bl) {
        if cross(ax, ay, dx, dy).abs() > epsilon * al {
            return;
        }
        let at = (ax * dx + ay * dy) / (al * al);
        let bt = -(bx * dx + by * dy) / (bl * bl);
        let dot = ax * bx + ay * by;
        add(at, bt);
        add(at + dot / (al * al), bt + dot / (bl * bl));
    } else {
        let at = cross(dx, dy, bx, by) / det;
        let bt = cross(dx, dy, ax, ay) / det;
        if at >= -epsilon / al
            && at <= 1. + epsilon / al
            && bt >= -epsilon / bl
            && bt <= 1. + epsilon / bl
        {
            add(at, bt);
        }
    }
}

#[no_mangle]
pub extern "C" fn planar_split(
    ax: f64,
    ay: f64,
    bx: f64,
    by: f64,
    epsilon: f64,
    budget: u32,
) -> i32 {
    with_planar(|g| {
        let line = [[ax, ay], [bx, by]];
        let bounds = Bounds::points(&line);
        let s = &g.edges;
        g.output.clear();
        let mut checks = 0;
        let valid = s.visit(s.root(), bounds, epsilon, false, &mut |id| {
            checks += 1;
            if checks > budget {
                return false;
            }
            if bounds.overlaps_blocker(s.bounds[id], epsilon) {
                split(line, s.data[id], epsilon, |a, b| {
                    g.output.extend([id as f64, a, b])
                });
            }
            true
        });
        g.info[2] = checks as f64;
        if valid {
            g.output.len() as i32
        } else {
            -1
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn distinguish_boundary_touch_from_tiny_intrusion() {
        let cell = Bounds::points(&[[0., 0.], [1., 1.]]);
        assert!(!enters([[-1., 0.], [2., 0.]], cell));
        assert!(!enters([[-1., 1.], [1., -1.]], cell));
        assert!(enters([[-1., 1e-11], [2., 1e-11]], cell));
    }
    #[test]
    fn crossings_overlap_and_near_miss() {
        let edge = [[0., 0.], [6., 0.]];
        assert_eq!(distance(edge, [[2., -1.], [2., 1.]]), 0.);
        assert!(distance(edge, [[2., 1e-12], [4., 1e-12]]) > 0.);
        let mut cuts = Vec::new();
        split(edge, [[5., 0.], [2., 0.]], 1e-8, |a, b| cuts.push((a, b)));
        assert_eq!(cuts.len(), 2);
        assert_eq!(cuts[0].0, 5. / 6.);
        assert_eq!(cuts[1].0, 5. / 6. - 0.5);
    }
}
