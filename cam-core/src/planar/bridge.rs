pub use super::assembly::bridge::{AssemblyMesh, AssemblyShapes};
use super::intersections::{planar_exposed, planar_split, planar_validate};
use super::walls::planar_wall;
use super::{
    planar_alloc, planar_build, planar_field, planar_inside, planar_offsets, planar_query,
    planar_sample, planar_select, Edge, Planar, Point, Triangle, PLANAR,
};
use crate::kernels::scoped;

/// The questions of `planar_query`, by its number.
#[derive(Clone, Copy, PartialEq)]
pub enum Query {
    Point = 0,
    Cell = 1,
    Segment = 2,
}

/// The fields of `planar_sample`, by its number.
#[derive(Clone, Copy, PartialEq)]
pub enum Sample {
    Offset = 0,
    Support = 1,
    Center = 2,
}

/// Boundaries of one operation. Each contour has its own edge tree, chosen by
/// `select`, and all of them share the triangles, the field and the output.
#[derive(Default)]
pub struct PlanarIndex(Planar);

impl PlanarIndex {
    fn run<T>(&mut self, f: impl FnOnce() -> T) -> T {
        scoped(&PLANAR, &mut self.0, f)
    }
    pub fn select(&mut self, id: usize) {
        self.run(|| planar_select(id));
    }
    /// `order` is the result of `orderSurfaceIds` with leaves of eight. `false`
    /// on an empty or oversized list, where the planner uses its own index, or
    /// on a coordinate that is not finite.
    pub fn load_triangles(&mut self, rows: &[Triangle], order: &[u32]) -> bool {
        if !rows.iter().flatten().flatten().all(|v| v.is_finite()) {
            return false;
        }
        if self.run(|| planar_alloc(true, rows.len())) == 0 {
            return false;
        }
        check(order, rows.len());
        self.0.triangles.data.copy_from_slice(rows);
        self.0.triangles.order.copy_from_slice(order);
        self.run(|| planar_build(true, false));
        true
    }
    /// Edges of the selected contour, or rectangles as two opposite corners.
    /// With `split` the leaves have twelve, in the tree and in `order`.
    pub fn load_edges(&mut self, rows: &[Edge], order: &[u32], split: bool) -> bool {
        if !rows.iter().flatten().flatten().all(|v| v.is_finite()) {
            return false;
        }
        if self.run(|| planar_alloc(false, rows.len())) == 0 {
            return false;
        }
        check(order, rows.len());
        self.0.edges.data.copy_from_slice(rows);
        self.0.edges.order.copy_from_slice(order);
        self.run(|| planar_build(false, split));
        true
    }
    fn edges(&self) {
        assert!(!self.0.edges.nodes.is_empty(), "contour without edges");
    }
    /// Nearest x and y, and the items checked by the last query. After a
    /// refused `sample`, the first value is the number of cells visited.
    pub fn info(&self) -> [f64; 3] {
        self.0.info
    }
    pub fn inside(&mut self, x: f64, y: f64) -> bool {
        if self.0.triangles.nodes.is_empty() {
            self.edges();
        }
        self.run(|| planar_inside(x, y))
    }
    /// Signed for a point. Minus one for a segment or cell that is not clear.
    pub fn query(&mut self, kind: Query, a: Point, b: Point, outside: bool) -> f64 {
        self.edges();
        self.run(|| planar_query(kind as u32, a[0], a[1], b[0], b[1], outside))
    }
    /// Rows `rows.start` to `rows.end` of a field with `nx` by `ny` cells. The
    /// items checked, or `None` past the budget or above 180 000 cells.
    #[allow(clippy::too_many_arguments)]
    pub fn sample(
        &mut self,
        kind: Sample,
        [nx, ny]: [usize; 2],
        rows: std::ops::Range<usize>,
        origin: Point,
        h: f64,
        shift: Point,
        outside: bool,
        budget: u32,
    ) -> Option<u32> {
        self.edges();
        let ([x0, y0], [sx, sy]) = (origin, shift);
        let checks = self.run(|| {
            planar_sample(
                nx,
                ny,
                rows.start,
                rows.end,
                x0,
                y0,
                h,
                sx,
                sy,
                kind as u32,
                outside,
                budget,
            )
        });
        u32::try_from(checks).ok()
    }
    /// The field with `n` cells, kept from `sample` when the size is the same.
    pub fn field(&mut self, n: usize) -> Option<&mut [f64]> {
        if self.run(|| planar_field(n)).is_null() {
            return None;
        }
        Some(&mut self.0.field)
    }
    /// Loops as a point count followed by its pairs. `None`: an open contour,
    /// where the adapter stops, or a field with another size.
    pub fn offsets(&mut self, nx: usize, ny: usize, h: f64, level: f64) -> Option<&[f64]> {
        let n = self.run(|| planar_offsets(nx, ny, h, level));
        (n >= 0).then_some(&self.0.output)
    }
    /// Uncovered parts of one triangle side, as pairs along it. `None` past the
    /// budget, where the adapter stops. `info` has the triangles checked.
    pub fn exposed(&mut self, id: usize, side: usize, budget: u32) -> Option<&[f64]> {
        let triangles = &self.0.triangles;
        assert!(!triangles.nodes.is_empty(), "no triangles");
        assert!(id < triangles.data.len() && side < 3, "no such side");
        let n = self.run(|| planar_exposed(id, side, budget));
        (n >= 0).then_some(&self.0.output)
    }
    /// Edges checked, negative when the last of them crosses or touches `id`.
    pub fn validate(&mut self, id: usize, next: usize, previous: usize) -> i32 {
        assert!(id < self.0.edges.bounds.len(), "no such edge");
        self.run(|| planar_validate(id, next, previous))
    }
    /// Edge, position along `a` to `b` and position along the edge, per cut.
    /// `None` past the budget, where the adapter stops.
    pub fn split(&mut self, a: Point, b: Point, epsilon: f64, budget: u32) -> Option<&[f64]> {
        self.edges();
        let n = self.run(|| planar_split(a[0], a[1], b[0], b[1], epsilon, budget));
        (n >= 0).then_some(&self.0.output)
    }
    /// Distance to rectangles loaded as edges, from a point when `b` is absent.
    pub fn wall(&mut self, a: Point, b: Option<Point>) -> f64 {
        self.edges();
        let [u, v] = b.unwrap_or(a);
        self.run(|| planar_wall(b.is_some(), a[0], a[1], u, v))
    }
}

fn check(order: &[u32], n: usize) {
    assert!(
        crate::parallel::bridge::permutation(order, n),
        "record order"
    );
}
