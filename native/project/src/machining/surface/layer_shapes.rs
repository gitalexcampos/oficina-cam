//! Ordered, unreconciled per-face geometry from adaptive-geometry.js.
//! No polygon union, queries, clearance decisions or machining output.
use super::*;

type Xy = [f64; 2];

// clipAbove, followed by primitive's XY duplicate and closure rules.
// Preserve vertical faces as points or segments and keep collinear vertices.
pub(super) fn clip(points: [Point; 3], cutoff: f64) -> Vec<Xy> {
    let mut out = Vec::with_capacity(4);
    let mut push = |p| {
        if out.last() != Some(&p) {
            out.push(p);
        }
    };
    for (i, a) in points.iter().enumerate() {
        let b = points[(i + 1) % 3];
        let inside = a[2] >= cutoff;
        if inside {
            push([a[0], a[1]]);
        }
        if inside != (b[2] >= cutoff) {
            let t = (cutoff - a[2]) / (b[2] - a[2]);
            push(std::array::from_fn(|k| a[k] + t * (b[k] - a[k])));
        }
    }
    if out.len() > 1 && out.first() == out.last() {
        out.pop();
    }
    out
}

fn area2(vertices: &[Xy]) -> f64 {
    let a = vertices[0];
    let mut value = 0.;
    for bc in vertices[1..].windows(2) {
        let (b, c) = (bc[0], bc[1]);
        value += (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    }
    value
}

struct Bounds {
    id: u32,
    lo: Xy,
    hi: Xy,
}

impl Bounds {
    fn new(id: usize, vertices: &[Xy]) -> Checked<Self> {
        let lo =
            std::array::from_fn(|k| vertices.iter().map(|p| p[k]).fold(f64::INFINITY, f64::min));
        let hi = std::array::from_fn(|k| {
            vertices
                .iter()
                .map(|p| p[k])
                .fold(f64::NEG_INFINITY, f64::max)
        });
        if (0..2).any(|k| !(lo[k] + hi[k]).is_finite()) {
            return Err(OUTSIDE.into());
        }
        Ok(Self {
            id: id as u32,
            lo,
            hi,
        })
    }
}

// Traverse buildIndex in construction order. Only the digest survives, with
// original face numbers in each leaf so even ties between equal boxes matter.
#[derive(Default)]
struct Order {
    hash: Sha256,
    nodes: usize,
    leaves: usize,
}

impl Order {
    fn visit(&mut self, faces: &mut [Bounds], cancelled: &dyn Fn() -> bool) -> Checked<()> {
        check(cancelled)?;
        if faces.is_empty() {
            return Ok(());
        }
        let (mut lo, mut hi) = (faces[0].lo, faces[0].hi);
        for face in &faces[1..] {
            for k in 0..2 {
                lo[k] = lo[k].min(face.lo[k]);
                hi[k] = hi[k].max(face.hi[k]);
            }
        }
        self.nodes += 1;
        for n in [lo[0], lo[1], hi[0], hi[1]] {
            self.hash.update(n.to_le_bytes());
        }
        if faces.len() <= 8 {
            self.leaves += 1;
            self.hash.update([faces.len() as u8]);
            for face in faces {
                self.hash.update(face.id.to_le_bytes());
            }
            return Ok(());
        }
        self.hash.update([0]);
        let axis = usize::from(hi[0] - lo[0] < hi[1] - lo[1]);
        let key = |b: &Bounds| b.lo[axis] + b.hi[axis];
        // Stable ordering for equal centers and either sign of zero.
        faces.sort_by(|a, b| key(a).partial_cmp(&key(b)).expect("finite center"));
        let (left, right) = faces.split_at_mut(faces.len() / 2);
        self.visit(left, cancelled)?;
        self.visit(right, cancelled)
    }
}

pub(super) fn digest(
    faces: &[Value],
    mask: &[u8],
    cutoff: f64,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Value> {
    let mut digest = Sha256::new();
    let mut sizes = [0usize; 5];
    let mut boxes = Vec::new();
    for (id, (face, &active)) in faces.iter().zip(mask).enumerate() {
        check(cancelled)?;
        if active == 0 {
            digest.update([0]);
            sizes[0] += 1;
            continue;
        }
        let vertices = clip(triangle(face)?, cutoff);
        if !(1..=4).contains(&vertices.len()) {
            return Err(OUTSIDE.into());
        }
        sizes[vertices.len()] += 1;
        digest.update([vertices.len() as u8]);
        let twice = area2(&vertices);
        if boxes.len() >= 200_000 {
            return Err(OUTSIDE.into());
        }
        boxes.push(Bounds::new(id, &vertices)?);
        for value in vertices.into_iter().flatten().chain([twice]) {
            if !value.is_finite() {
                return Err(OUTSIDE.into());
            }
            digest.update(value.to_le_bytes());
        }
    }
    let mut order = Order::default();
    order.visit(&mut boxes, cancelled)?;
    check(cancelled)?;
    Ok(
        json!({"sizes":sizes,"ordered":format!("{:x}",digest.finalize()),
      "nodes":order.nodes,"leaves":order.leaves,"index":format!("{:x}",order.hash.finalize())}),
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sloping_face_grows_and_keeps_winding() {
        let peak = [0., 0., 2.];
        let a = [4., 0., -2.];
        let b = [0., 4., -2.];
        for (z, side) in [(1., 1.), (0., 2.), (-1., 3.), (-2., 4.)] {
            let vertices = clip([peak, a, b], z);
            assert_eq!(vertices, [[0., 0.], [side, 0.], [0., side]]);
            assert_eq!(area2(&vertices), side * side);
            assert_eq!(area2(&clip([peak, b, a], z)), -side * side);
        }
    }

    #[test]
    fn coincident_xy_and_four_vertex_clip() {
        let top = [0., 0., 1.];
        let end = [1., 0., 1.];
        assert_eq!(clip([top, top, [0., 0., -1.]], 0.), [[0., 0.]]);
        assert_eq!(
            clip([top, end, [0., 0., -1.]], 0.),
            [[0., 0.], [1., 0.], [0.5, 0.]]
        );
        let quad = clip([top, end, [0., 2., -1.]], 0.);
        assert_eq!(quad, [[0., 0.], [1., 0.], [0.5, 1.], [0., 1.]]);
        assert_eq!(area2(&quad), 1.5);
    }

    #[test]
    fn tied_boxes_keep_input_order_and_empty_level_has_no_nodes() {
        let mut tree = Order::default();
        tree.visit(&mut [], &|| false).unwrap();
        assert_eq!((tree.nodes, tree.leaves), (0, 0));
        let mut items: Vec<_> = (0..17)
            .rev()
            .map(|id| Bounds::new(id, &[[0., 0.], [2., 2.]]).unwrap())
            .collect();
        tree.visit(&mut items, &|| false).unwrap();
        assert_eq!((tree.nodes, tree.leaves), (5, 3));
        assert!(items.iter().map(|b| b.id).eq((0..17).rev()));
    }

    #[test]
    fn cancellation_discards_partial_layer() {
        let faces = vec![json!([0, 0, 1, 1, 0, 1, 0, 1, 1]); 2];
        let seen = std::cell::Cell::new(0);
        let result = digest(&faces, &[1, 1], 0., &|| {
            seen.set(seen.get() + 1);
            seen.get() > 1
        });
        assert_eq!(result.unwrap_err(), "cancelled");
    }
}
