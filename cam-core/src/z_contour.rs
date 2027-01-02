//! Plane sections for Z-level finishing. Selected CAD patches precede the
//! clipped mesh facets; their order and the two sides of vertical walls
//! determine the subsequent chain order in the postprocessor.
use crate::stock::js_length as hypot;
use std::cell::RefCell;

type Point = [f64; 3];
const EPS: f64 = 1e-7;
const MIN_SLOPE: f64 = -0.002;

fn point(data: &[f64]) -> Point {
    [data[0], data[1], data[2]]
}
fn mix(a: Point, b: Point, t: f64) -> Point {
    std::array::from_fn(|i| a[i] + (b[i] - a[i]) * t)
}
fn near(a: Point, b: Point) -> bool {
    hypot(a[0] - b[0], a[1] - b[1]) < EPS
}

// STL polygons may have extra collinear vertices after clipping to a region.
// Keep the first minimum and the last maximum of the stable JS axis sort.
fn mesh_slice(data: &[f64], z: f64, hits: &mut Vec<Point>) -> Option<[Point; 2]> {
    hits.clear();
    let mut add = |p| {
        if !hits.iter().any(|&q| near(p, q)) {
            hits.push(p);
        }
    };
    for i in (0..data.len()).step_by(3) {
        let a = point(&data[i..]);
        let b = point(&data[(i + 3) % data.len()..]);
        let u = a[2] - z;
        let v = b[2] - z;
        if u.abs() < EPS {
            add(a);
        }
        if u * v < 0. {
            add(mix(a, b, u / (u - v)));
        }
    }
    if hits.len() < 2 {
        return None;
    }
    let axis = usize::from((hits[1][0] - hits[0][0]).abs() < (hits[1][1] - hits[0][1]).abs());
    let (mut lo, mut hi) = (hits[0], hits[0]);
    for &hit in &hits[1..] {
        if hit[axis] < lo[axis] {
            lo = hit;
        }
        if hit[axis] >= hi[axis] {
            hi = hit;
        }
    }
    Some([lo, hi])
}

#[derive(Copy, Clone, Default)]
struct Hit {
    center: Point,
    contact: Point,
    slope: f64,
}
impl Hit {
    fn read(v: &[f64]) -> Self {
        Self {
            center: point(v),
            contact: point(&v[3..]),
            slope: v[6],
        }
    }
    fn along(self, b: Self, t: f64) -> Self {
        Self {
            center: mix(self.center, b.center, t),
            contact: mix(self.contact, b.contact, t),
            slope: self.slope + t * (b.slope - self.slope),
        }
    }
}

// Offset STEP patches carry both the center and its surface contact. Trim
// intersections at the accessibility threshold, not at the mesh silhouette.
fn cad_slice(data: &[f64], z: f64) -> Option<[Hit; 2]> {
    let mut hits = [Hit::default(); 2];
    let mut n = 0;
    let mut add = |h: Hit| {
        if !hits[..n].iter().any(|q| near(q.center, h.center)) {
            if n == 2 {
                return None;
            }
            hits[n] = h;
            n += 1;
        }
        Some(())
    };
    for i in (0..21).step_by(7) {
        let a = Hit::read(&data[i..]);
        let b = Hit::read(&data[(i + 7) % 21..]);
        let u = a.center[2] - z;
        let v = b.center[2] - z;
        if u.abs() < EPS {
            add(a.along(a, 0.))?;
        }
        if u * v < 0. {
            add(a.along(b, u / (u - v)))?;
        }
    }
    let [a, b] = hits;
    if n != 2 || (a.slope < MIN_SLOPE && b.slope < MIN_SLOPE) {
        return None;
    }
    if (a.slope < MIN_SLOPE) != (b.slope < MIN_SLOPE) {
        hits[usize::from(a.slope >= MIN_SLOPE)] =
            a.along(b, (a.slope - MIN_SLOPE) / (a.slope - b.slope));
    }
    Some(hits)
}

struct Record {
    start: usize,
    end: usize,
    min_z: f64,
    max_z: f64,
}

#[derive(Default)]
struct Sections {
    data: Vec<f64>,
    patches: usize,
    radius: f64,
    offset: f64,
    records: Vec<Record>,
    // Source id, side, two cutter centers, two contacts.
    segments: Vec<[f64; 14]>,
    hits: Vec<Point>,
}

impl Sections {
    fn index(&mut self, count: usize) -> bool {
        if count < self.patches
            || count > self.data.len() / 13
            || self.records.try_reserve_exact(count).is_err()
        {
            return false;
        }
        let mut start = 0;
        for i in 0..count {
            let cad = i < self.patches;
            let (head, stride, n) = if cad {
                (0, 7, 3)
            } else {
                let Some(&length) = self.data.get(start) else {
                    return false;
                };
                if length < 3. || length > self.data.len() as f64 / 3. {
                    return false;
                }
                (4, 3, length as usize)
            };
            let end = start + head + stride * n;
            let Some(vertices) = self.data.get(start + head..end) else {
                return false;
            };
            let (mut min_z, mut max_z) = (f64::INFINITY, f64::NEG_INFINITY);
            for p in vertices.chunks_exact(stride) {
                min_z = min_z.min(p[2]);
                max_z = max_z.max(p[2]);
            }
            self.records.push(Record {
                start,
                end,
                min_z,
                max_z,
            });
            start = end;
        }
        start == self.data.len()
    }

    fn plane(&mut self, z: f64) {
        self.segments.clear();
        for (i, rec) in self.records.iter().enumerate() {
            let raw = &self.data[rec.start..rec.end];
            let cad = i < self.patches;
            let contact_z = if cad {
                z
            } else {
                z + self.radius - self.offset * raw[3]
            };
            if rec.min_z - contact_z > EPS || contact_z - rec.max_z > EPS {
                continue;
            }
            let mut emit = |side: f64, a: Point, b: Point, c: Point, d: Point| {
                self.segments.push([
                    i as f64, side, a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0],
                    d[1], d[2],
                ]);
            };
            if cad {
                if let Some([a, b]) = cad_slice(raw, z) {
                    emit(1., a.center, b.center, a.contact, b.contact);
                }
            } else if let Some([a, b]) = mesh_slice(&raw[4..], contact_z, &mut self.hits) {
                let center = |p: Point, sign: f64| {
                    [
                        p[0] + sign * raw[1] * self.offset,
                        p[1] + sign * raw[2] * self.offset,
                        z,
                    ]
                };
                emit(1., center(a, 1.), center(b, 1.), a, b);
                if raw[3].abs() < 1e-10 {
                    emit(-1., center(a, -1.), center(b, -1.), a, b);
                }
            }
        }
    }
}

thread_local! {static SECTIONS:RefCell<Sections>=RefCell::new(Sections::default());}

// All coordinates are uploaded once into a private instance. Only segments
// from the current plane cross the boundary back to the planner.
#[no_mangle]
pub extern "C" fn z_contour_start(
    words: usize,
    patches: usize,
    radius: f64,
    offset: f64,
) -> *mut f64 {
    let mut s = Sections {
        patches,
        radius,
        offset,
        ..Sections::default()
    };
    if words == 0 || s.data.try_reserve_exact(words).is_err() {
        return std::ptr::null_mut();
    }
    s.data.resize(words, 0.);
    let ptr = s.data.as_mut_ptr();
    SECTIONS.with_borrow_mut(|cell| *cell = s);
    ptr
}

#[no_mangle]
pub extern "C" fn z_contour_append(count: usize) -> bool {
    SECTIONS.with_borrow_mut(|s| s.index(count))
}

#[no_mangle]
pub extern "C" fn z_contour_plane(z: f64) -> *const f64 {
    SECTIONS.with_borrow_mut(|s| {
        s.plane(z);
        s.segments.as_ptr().cast()
    })
}

#[no_mangle]
pub extern "C" fn z_contour_count() -> usize {
    SECTIONS.with_borrow(|s| s.segments.len())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clipped_vertical_wall_keeps_both_offsets() {
        let mut s = Sections {
            radius: 1.,
            offset: 1.1,
            data: vec![
                5., 1., 0., 0., 5., 0., 0., 5., 2., 0., 5., 6., 0., 5., 6., -4., 5., 0., -4.,
            ],
            ..Sections::default()
        };
        assert!(s.index(1));
        s.plane(-1.);
        assert_eq!(s.segments.len(), 2);
        assert_eq!(&s.segments[0][2..8], &[6.1, 0., -1., 6.1, 6., -1.]);
        assert_eq!(&s.segments[1][2..8], &[3.9, 0., -1., 3.9, 6., -1.]);
        s.plane(-6.);
        assert!(s.segments.is_empty());
    }

    #[test]
    fn trim_crossing_at_cad_undercut() {
        let data = [
            0., 0., 0., 0., 1., 0., -0.102, 8., 0., 0., 8., 1., 0., 0.098, 0., 4., 2., 0., 5., 2.,
            0.3,
        ];
        let [a, b] = cad_slice(&data, 0.).unwrap();
        assert!((a.center[0] - 4.).abs() < 1e-12);
        assert_eq!(a.contact[1], 1.);
        assert_eq!(b.center[0], 8.);
    }
}

/// Owned, read-only access to the same mesh section kernel as z_contour_plane.
/// The caller supplies clipped polygon records in the existing mesh layout.
#[cfg(feature = "rust-xy")]
pub struct MeshSections(Sections);

#[cfg(feature = "rust-xy")]
impl MeshSections {
    pub fn new(data: Vec<f64>, count: usize, radius: f64, offset: f64) -> Option<Self> {
        if count == 0
            || !data.iter().all(|x| x.is_finite())
            || !radius.is_finite()
            || radius <= 0.
            || !offset.is_finite()
            || offset <= 0.
        {
            return None;
        }
        let mut sections = Sections {
            data,
            radius,
            offset,
            ..Default::default()
        };
        if !sections.index(count)
            || sections
                .records
                .iter()
                .any(|r| sections.data[r.start].fract() != 0.)
        {
            return None;
        }
        Some(Self(sections))
    }

    pub fn plane(&mut self, z: f64) -> Option<&[[f64; 14]]> {
        if !z.is_finite() {
            return None;
        }
        self.0.plane(z);
        let rows = self.0.segments.as_slice();
        rows.iter().flatten().all(|x| x.is_finite()).then_some(rows)
    }
}

#[cfg(all(test, feature = "rust-xy"))]
#[test]
fn xy_mesh_rejects_invalid_records_and_nonfinite_levels() {
    let raw = vec![3., 1., 0., 0., 5., 0., 0., 5., 6., 0., 5., 6., -4.];
    let mut reader = MeshSections::new(raw.clone(), 1, 1., 1.1).unwrap();
    assert_eq!(reader.plane(-2.).unwrap().len(), 2);
    for invalid in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
        assert!(reader.plane(invalid).is_none());
        let mut bad = raw.clone();
        bad[6] = invalid;
        assert!(MeshSections::new(bad, 1, 1., 1.1).is_none());
    }
    for invalid in [f64::NAN, f64::INFINITY, -1., 0.] {
        assert!(MeshSections::new(raw.clone(), 1, invalid, 1.1).is_none());
        assert!(MeshSections::new(raw.clone(), 1, 1., invalid).is_none());
    }
    for count in [0, 2, usize::MAX] {
        assert!(MeshSections::new(raw.clone(), count, 1., 1.1).is_none());
    }
    for length in [0., 2., 3.5, 4.] {
        let mut bad = raw.clone();
        bad[0] = length;
        assert!(MeshSections::new(bad, 1, 1., 1.1).is_none());
    }
    assert_eq!(reader.plane(-2.).unwrap().len(), 2);
}

#[cfg(feature = "rust-kernels")]
pub mod bridge;
