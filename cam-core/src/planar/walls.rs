//! Closed stock rectangles used by a shank or holder above the flute.
//! Tangency counts as zero clearance, unlike entry into an open support cell.
use super::{sum_sq, with_planar, Bounds, Edge, Index, Mode, Point, Search};

fn point_distance(rect: Bounds, [x, y]: Point) -> (f64, Point) {
    let p = [
        rect.left.max(rect.right.min(x)),
        rect.bottom.max(rect.top.min(y)),
    ];
    (sum_sq(x - p[0], y - p[1]), p)
}

fn segment_distance(rect: Bounds, [a, b]: Edge) -> f64 {
    let (mut low, mut high) = (0_f64, 1_f64);
    for (i, min, max) in [(0, rect.left, rect.right), (1, rect.bottom, rect.top)] {
        let delta = b[i] - a[i];
        if delta.abs() < 1e-15 {
            if a[i] < min || a[i] > max {
                low = 1.;
                high = 0.;
                break;
            }
            continue;
        }
        let (u, v) = ((min - a[i]) / delta, (max - a[i]) / delta);
        low = low.max(u.min(v));
        high = high.min(u.max(v));
    }
    if low <= high {
        return 0.;
    }
    let mut best = point_distance(rect, a).0.min(point_distance(rect, b).0);
    let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
    let length_sq = sum_sq(dx, dy);
    for x in [rect.left, rect.right] {
        for y in [rect.bottom, rect.top] {
            let (x, y) = (x - a[0], y - a[1]);
            let t = if length_sq > 0. {
                ((x * dx + y * dy) / length_sq).clamp(0., 1.)
            } else {
                0.
            };
            // Subtract the projection last, as in planarWallPointSegment.
            best = best.min(sum_sq(x - t * dx, y - t * dy));
        }
    }
    best
}

impl Index<2> {
    fn walls(&self, index: usize, q: &mut Search) -> bool {
        let node = &self.nodes[index];
        if q.prune(node.bounds) {
            return true;
        }
        if let Some([left, right]) = node.children {
            return self.walls(right, q) && self.walls(left, q);
        }
        for &id in &self.order[node.start..node.end] {
            let rect = self.bounds[id as usize];
            if q.kind == Mode::Segment && q.prune(rect) {
                continue;
            }
            q.checks += 1;
            if q.kind == Mode::Point {
                let (d, p) = point_distance(rect, q.line[0]);
                if d < q.best {
                    q.best = d;
                    q.hit = p;
                }
            } else {
                q.best = q.best.min(segment_distance(rect, q.line));
            }
            if q.best == 0. {
                return false;
            }
        }
        true
    }
}

#[no_mangle]
pub extern "C" fn planar_wall(segment: bool, x: f64, y: f64, u: f64, v: f64) -> f64 {
    with_planar(|g| {
        let mut q = Search::new(
            if segment { Mode::Segment } else { Mode::Point },
            [[x, y], [u, v]],
        );
        g.edges.walls(g.edges.root(), &mut q);
        g.info = [q.hit[0], q.hit[1], q.checks as f64];
        q.best.sqrt()
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn stock_rectangles_include_tangency_and_interior_crossings() {
        let rect = Bounds::points(&[[0., 0.], [1., 1.]]);
        assert_eq!(segment_distance(rect, [[-1., 1.], [2., 1.]]), 0.);
        assert_eq!(segment_distance(rect, [[0.5, -1.], [0.5, 2.]]), 0.);
        assert_eq!(segment_distance(rect, [[-1., 2.], [2., 2.]]), 1.);
        assert_eq!(segment_distance(rect, [[2., 2.], [2., 2.]]), 2.);
        assert_eq!(point_distance(rect, [0.5, 0.5]), (0., [0.5, 0.5]));
    }
}
