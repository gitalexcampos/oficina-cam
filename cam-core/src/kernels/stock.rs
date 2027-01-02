//! The XY stock, with the wave estimates, trial turn, passage proofs, hybrid
//! table, local frontier and ranking batch of the same Wasm instance.
use super::scoped;
use crate::anchors::bridge::Anchors;
use crate::hybrid::bridge::Table;
use crate::passage::bridge::Probes;
use crate::ranking::bridge::Batch;
use crate::{Kernel, Sweep};

type Point = [f64; 2];
pub const HYBRID_TABLE: usize = crate::hybrid::bridge::LENGTH;

/// The remaining arguments of `check_cut`. The adapter passes `limit` through
/// the integer conversion of JavaScript, which drops a fraction.
#[derive(Clone, Copy)]
pub struct CutCheck {
    pub count: u32,
    pub half: f64,
    pub angular: f64,
    pub limit: i32,
    pub radial: f64,
    pub trial: bool,
}

/// Arguments of `hybrid_turn` after the vertex, in the order of the export.
#[derive(Clone, Copy)]
pub struct HybridTurn {
    pub span: usize,
    pub trim: f64,
    pub sector: f64,
    pub slack: f64,
    pub a: Point,
    pub b: Point,
    pub middle: Point,
    pub middle_margin: f64,
    pub limit: f64,
    pub load: f64,
}

pub struct CutStock {
    kernel: Option<Box<Kernel>>,
    probes: Probes,
    table: Table,
    anchors: Anchors,
    batch: Batch,
}

impl CutStock {
    /// `None`: the JavaScript planner uses its own `sweptStock`.
    pub fn new(radius: f64, min: Point, max: Point) -> Option<Self> {
        let mut kernel = None;
        scoped(&crate::STATE, &mut kernel, || {
            crate::stock_init(radius, min[0], min[1], max[0], max[1])
        })
        .then(|| Self {
            kernel,
            probes: Probes::default(),
            table: Table::default(),
            anchors: Anchors::default(),
            batch: Batch::default(),
        })
    }
    fn run<T>(&mut self, f: impl FnOnce() -> T) -> T {
        scoped(&crate::STATE, &mut self.kernel, f)
    }
    fn kernel(&mut self) -> &mut Kernel {
        self.kernel.as_mut().expect("set by new")
    }

    pub fn set_widths(&mut self, widths: &[f64; 180]) {
        self.kernel().widths = *widths;
    }
    pub fn set_offsets(&mut self, offsets: &[Point; 180]) {
        self.kernel().offsets = *offsets;
    }
    pub fn set_samples(&mut self, samples: &[[Point; 20]; 32]) {
        self.kernel().samples = *samples;
    }

    pub fn add(&mut self, a: Point, b: Point, r: f64) {
        self.run(|| crate::stock_add(a[0], a[1], b[0], b[1], r));
    }
    pub fn clear(&mut self, x: f64, y: f64) -> bool {
        self.run(|| crate::stock_clear(x, y))
    }
    pub fn certifies(&mut self, x: f64, y: f64, margin: f64) -> bool {
        self.run(|| crate::stock_certifies(x, y, margin))
    }
    pub fn disk(&mut self, x: f64, y: f64, reach: f64) -> bool {
        self.run(|| crate::stock_disk(x, y, reach))
    }
    /// Number of the sweep, in the order of `add`, from one. Zero is none.
    pub fn witness(&mut self, x: f64, y: f64, margin: f64) -> u32 {
        self.run(|| crate::stock_witness(x, y, margin))
    }
    pub fn axis(&mut self, a: Point, b: Point) -> bool {
        self.run(|| crate::stock_axis(a[0], a[1], b[0], b[1]))
    }
    pub fn nearby(&mut self, x: f64, y: f64) -> &[u32] {
        self.run(|| crate::stock_nearby(x, y));
        &self.kernel().stock.nearby
    }
    /// The sweep that `witness` and `nearby` number. Zero is an empty record.
    pub fn sweep(&self, id: u32) -> Option<Sweep> {
        let kernel = self.kernel.as_ref()?;
        kernel.stock.sweeps.get(id as usize).copied()
    }

    pub fn nominal_init(&mut self) {
        self.run(crate::nominal_init);
    }
    pub fn nominal_add(&mut self, a: Point, b: Point) {
        assert!(self.kernel().nominal.is_some(), "nominal index not started");
        self.run(|| crate::nominal_add(a[0], a[1], b[0], b[1]));
    }
    pub fn nominal_witness(&mut self, x: f64, y: f64, margin: f64) -> u32 {
        assert!(self.kernel().nominal.is_some(), "nominal index not started");
        self.run(|| crate::nominal_witness(x, y, margin))
    }

    pub fn trial_reset(&mut self) {
        self.run(crate::trial_reset);
    }
    pub fn trial_contains(&mut self, x: f64, y: f64, margin: f64) -> bool {
        self.run(|| crate::trial_contains(x, y, margin))
    }
    pub fn trial_append(&mut self, a: Point, b: Point) {
        self.run(|| crate::trial_append(a[0], a[1], b[0], b[1]));
    }

    pub fn check_cut(&mut self, a: Point, b: Point, c: CutCheck) -> bool {
        self.run(|| {
            crate::check_cut(
                a[0], a[1], b[0], b[1], c.count, c.half, c.angular, c.limit, c.radial, c.trial,
            )
        })
    }
    /// Negative when the engagement limit is exceeded.
    pub fn wave_estimate(&mut self, a: Point, b: Point, heading: usize, limit: f64) -> f64 {
        assert!(heading < 32, "heading outside the sample table");
        self.run(|| crate::wave_estimate(a[0], a[1], b[0], b[1], heading, limit))
    }
    /// Each candidate is the snapped x and y, the direction index and the
    /// absolute turn. Returns the ranked direction indices.
    pub fn wave_rank(
        &mut self,
        from: Point,
        limit: f64,
        long: bool,
        best_first: bool,
        candidates: &[[f64; 4]],
    ) -> &[f64] {
        self.batch.fill(candidates);
        let Self { kernel, batch, .. } = self;
        let n = batch.run(|| {
            scoped(&crate::STATE, kernel, || {
                let count = candidates.len();
                crate::ranking::wave_rank(from[0], from[1], limit, long, best_first, count)
            })
        });
        batch.ranked(n)
    }

    pub fn anchors_reset(&mut self) {
        self.anchors.reset();
    }
    pub fn anchors_push(&mut self, x: f64, y: f64) {
        self.anchors.push(x, y);
    }
    pub fn anchors_len(&mut self) -> u32 {
        self.anchors.len()
    }
    /// Identifier of the chosen anchor, in the order of `anchors_push`.
    pub fn anchors_pop(&mut self, x: f64, y: f64, penalty: f64, cap: f64) -> Option<u32> {
        self.anchors.pop(x, y, penalty, cap)
    }

    pub fn set_probes(&mut self, probes: &[Point; 12]) {
        self.probes.set(probes);
    }
    pub fn sweep_clear(&mut self, a: Point, b: Point, extra: Option<[Point; 2]>) -> bool {
        let [c, d] = extra.unwrap_or_default();
        let has_extra = extra.is_some();
        self.passage(|| {
            crate::passage::stock_sweep_clear(
                a[0], a[1], b[0], b[1], has_extra, c[0], c[1], d[0], d[1],
            )
        })
    }
    pub fn rectangle_clear(&mut self, a: Point, b: Point, length: f64) -> bool {
        self.passage(|| crate::passage::stock_rectangle_clear(a[0], a[1], b[0], b[1], length))
    }
    pub fn link_clear(&mut self, a: Point, b: Point) -> bool {
        self.passage(|| crate::passage::stock_link_clear(a[0], a[1], b[0], b[1]))
    }
    fn passage<T>(&mut self, f: impl FnOnce() -> T) -> T {
        let Self { kernel, probes, .. } = self;
        probes.run(|| scoped(&crate::STATE, kernel, f))
    }

    /// The trigonometric table of `hybridTable`, with `HYBRID_TABLE` values.
    pub fn hybrid_table(&mut self) -> &mut [f64] {
        self.table.values()
    }
    pub fn hybrid_turn(&mut self, at: Point, t: HybridTurn) -> bool {
        self.hybrid(|| {
            crate::hybrid::hybrid_turn(
                at[0],
                at[1],
                t.span,
                t.trim,
                t.sector,
                t.slack,
                t.a[0],
                t.a[1],
                t.b[0],
                t.b[1],
                t.middle[0],
                t.middle[1],
                t.middle_margin,
                t.limit,
                t.load,
            )
        })
    }
    pub fn hybrid_preserved(&mut self, at: Point, inner: f64, outer: f64) -> bool {
        self.hybrid(|| crate::hybrid::hybrid_preserved(at[0], at[1], inner, outer))
    }
    fn hybrid<T>(&mut self, f: impl FnOnce() -> T) -> T {
        let Self { kernel, table, .. } = self;
        table.run(|| scoped(&crate::STATE, kernel, f))
    }
}
