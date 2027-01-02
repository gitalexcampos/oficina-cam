//! Repeat, through `kernels`, the calls that `tests/parity/f5/kernels/record.mjs`
//! took from the WebAssembly of the application, and compare every bit.
use oficina_cam_core::kernels::*;
use std::collections::{BTreeMap, HashMap};

/// Canonical bytes, as the recorder writes them.
#[derive(Default)]
struct Bytes(Vec<u8>);
impl Bytes {
    fn f(mut self, values: &[f64]) -> Self {
        for v in values {
            let v = if v.is_nan() {
                f64::from_bits(0x7ff8_0000_0000_0000)
            } else {
                *v
            };
            self.0.extend(v.to_le_bytes());
        }
        self
    }
    fn u(mut self, values: &[u32]) -> Self {
        self.0.extend(values.iter().flat_map(|v| v.to_le_bytes()));
        self
    }
    fn i(mut self, values: &[i32]) -> Self {
        self.0.extend(values.iter().flat_map(|v| v.to_le_bytes()));
        self
    }
    fn b(mut self, values: &[u8]) -> Self {
        self.0.extend(values);
        self
    }
    fn digest(&self) -> Vec<u8> {
        let (mut a, mut b) = (0x811c_9dc5_u32, 0x9747_b28c_u32);
        for chunk in self.0.chunks(4) {
            let mut word = [0; 4];
            word[..chunk.len()].copy_from_slice(chunk);
            let w = u32::from_le_bytes(word);
            a = (a ^ w).wrapping_mul(16_777_619);
            b = (b ^ w).wrapping_mul(0x85eb_ca6b).wrapping_add(1);
            b = b.rotate_left(13);
        }
        [a.to_le_bytes(), b.to_le_bytes()].concat()
    }
}
fn f(values: &[f64]) -> Bytes {
    Bytes::default().f(values)
}

fn doubles(bytes: &[u8]) -> Vec<f64> {
    let read = |c: &[u8]| f64::from_le_bytes(c.try_into().unwrap());
    bytes.chunks_exact(8).map(read).collect()
}
fn words(bytes: &[u8]) -> Vec<u32> {
    let read = |c: &[u8]| u32::from_le_bytes(c.try_into().unwrap());
    bytes.chunks_exact(4).map(read).collect()
}
fn rows<const N: usize>(values: &[f64]) -> Vec<[f64; N]> {
    values
        .chunks_exact(N)
        .map(|c| c.try_into().unwrap())
        .collect()
}
fn triangles(values: &[f64]) -> Vec<[[f64; 3]; 3]> {
    let cut = |t: &[f64; 9]| std::array::from_fn(|i| std::array::from_fn(|j| t[3 * i + j]));
    rows::<9>(values).iter().map(cut).collect()
}
fn flat_triangles(values: &[f64]) -> Vec<[[f64; 2]; 3]> {
    let cut = |t: &[f64; 6]| [[t[0], t[1]], [t[2], t[3]], [t[4], t[5]]];
    rows::<6>(values).iter().map(cut).collect()
}
fn cutter(a: &[f64]) -> Cutter {
    Cutter {
        kind: a[0] as u32,
        radius: a[1],
        tip: a[2],
        tangent: a[3],
        join_z: a[4],
        slope: a[5],
        drill_length: a.get(6).copied().unwrap_or(0.),
    }
}
/// The integer conversion of JavaScript at the border of the module.
fn int(x: f64) -> i32 {
    if x.is_finite() {
        x.trunc().rem_euclid(4_294_967_296.) as u32 as i32
    } else {
        0
    }
}
fn uint(x: f64) -> u32 {
    int(x) as u32
}
fn size(x: f64) -> usize {
    uint(x) as usize
}

#[derive(Default)]
struct Instance {
    staged: Vec<f64>,
    start: Vec<f64>,
    geometry: Option<Projection>,
    pocket: Option<PocketField>,
    conventional: Option<ConventionalGrid>,
    transfers: Option<TransferGrid>,
    rest: Option<RestStock>,
    stock: Option<CutStock>,
    surface: Option<SurfaceIndex>,
    support: Option<SupportGrid>,
    reach: Option<ReachIndex>,
    sections: Option<ContourSections>,
    planar: PlanarIndex,
    shapes: AssemblyShapes,
    mesh: Option<AssemblyMesh>,
    vcarve: VCarve,
    motion: Option<LinkMotion>,
}

type Reply = (f64, Bytes);
fn only(value: f64) -> Reply {
    (value, Bytes::default())
}
fn yes(value: bool) -> Reply {
    only(f64::from(u8::from(value)))
}
fn done() -> Reply {
    only(0.)
}

impl Instance {
    fn call(&mut self, name: &str, a: &[f64], input: &[u8], given: f64) -> Option<Reply> {
        let p = |i: usize| [a[i], a[i + 1]];
        let q = |i: usize| [a[i], a[i + 1], a[i + 2]];
        let on = |i: usize| a[i] != 0.;
        Some(match name {
            "geometry_start" => {
                self.staged.clear();
                self.start = a.to_vec();
                done()
            }
            "geometry_append" => {
                self.staged.extend(doubles(input));
                // Refused while loading: nothing else can follow.
                if given == 0. {
                    return Projection::new(&rows(&self.staged), self.start[0])
                        .is_none()
                        .then(done);
                }
                yes(true)
            }
            "geometry_finish" => {
                let level = Projection::new(&rows(&self.staged), self.start[0])?;
                let result = level.result();
                self.geometry = Some(level);
                (0., f(&result))
            }
            "geometry_point" => (
                0.,
                f(&self.geometry.as_mut()?.point(a[0], a[1], uint(a[2]))),
            ),
            "geometry_segment" => {
                let level = self.geometry.as_mut()?;
                (0., f(&level.segment(p(0), p(2), uint(a[4]), a[5])))
            }

            "pocket_refused" => {
                let refused = PocketField::new(&[], size(a[0]), size(a[1]), a[2]).is_none();
                return refused.then(done);
            }
            "pocket_field" => {
                self.pocket = PocketField::new(input, size(a[0]), size(a[1]), a[2]);
                only(self.pocket.as_ref()?.maximum())
            }
            "pocket_level" => match self.pocket.as_mut()?.level(a[0]) {
                Some(loops) => (loops.len() as f64, f(loops)),
                None => only(-1.),
            },
            "pocket_cover" => {
                let pocket = self.pocket.as_mut()?;
                match pocket.cover(input, size(a[0]), size(a[1]), p(2), a[4]) {
                    Some(cells) => (1., Bytes::default().b(cells)),
                    None => done(),
                }
            }
            "pocket_cells" => (0., Bytes::default().b(self.pocket.as_ref()?.cells())),
            "pocket_paint" => {
                self.pocket.as_mut()?.paint(p(0), p(2), a[4]);
                done()
            }
            "pocket_segments" => {
                let mut table = rows(&doubles(input));
                table.resize(size(a[0]), [0.; 4]);
                yes(self.pocket.as_mut()?.segments(&table).is_some())
            }
            "pocket_candidate" => {
                let found = self
                    .pocket
                    .as_mut()?
                    .candidate(a[0], a[1], size(a[2]), a[3]);
                only(found.map_or(-1., |i| i as f64))
            }

            "conventional_init" => {
                self.conventional =
                    ConventionalGrid::new(size(a[0]), size(a[1]), a[2], a[3], a[4], on(5), on(6));
                yes(self.conventional.is_some())
            }
            "link_grid_init" => {
                self.conventional = None;
                self.transfers = TransferGrid::new(size(a[0]), size(a[1]), a[2], a[3], a[4]);
                yes(self.transfers.is_some())
            }
            "conventional_seed" => {
                let n = input.len() / 18;
                let heights = doubles(&input[..16 * n]);
                let (stock, selected) = input[16 * n..].split_at(n);
                let (initial, model) = heights.split_at(n);
                let grid = self.conventional.as_mut()?;
                match grid.seed(initial, model, stock, selected) {
                    Some(distances) => (0., f(distances)),
                    None => done(),
                }
            }
            "transfer_seed" => {
                let n = input.len() / 9;
                let initial = doubles(&input[..8 * n]);
                self.transfers.as_mut()?.seed(&initial, &input[8 * n..]);
                done()
            }
            "conventional_mask" => {
                let mask = self.conventional.as_mut()?.mask(a[0], a[1], on(2));
                (0., Bytes::default().b(mask))
            }
            "conventional_layer" => {
                let grid = self.conventional.as_mut()?;
                let n = grid.distance().len();
                let fresh = input.get(n..).filter(|_| !on(1));
                let parts = grid.layer(&input[..n], fresh, a[0]);
                let (count, parts) = (parts.len() as f64, f(parts));
                (count, parts.f(grid.distance()).i(grid.labels()))
            }
            "conventional_fronts" => {
                let lines = self.conventional.as_mut()?.fronts(a[0]);
                (lines.len() as f64, f(lines))
            }
            "conventional_cut" => only(match &mut self.conventional {
                Some(grid) => grid.cut(p(0), p(2), a[4], a[5], on(6)),
                None => self.transfers.as_mut()?.cut(p(0), p(2), a[4], a[5]),
            }),
            "conventional_probe" => {
                let Some(grid) = &mut self.conventional else {
                    let grid = self.transfers.as_mut()?;
                    return Some(only(grid.highest(p(0), p(2), a[4])));
                };
                let what = [
                    Probe::Highest,
                    Probe::Blocked,
                    Probe::Remaining,
                    Probe::Gain,
                ];
                only(grid.probe(p(0), p(2), a[4], a[5], what[size(a[6])]))
            }
            "conventional_point" => {
                yes(self
                    .conventional
                    .as_mut()?
                    .point(size(a[0]), a[1], a[2], a[3]))
            }
            "conventional_safe" => {
                yes(self
                    .conventional
                    .as_mut()?
                    .safe(p(0), p(2), a[4], a[5], a[6]))
            }
            "conventional_cleared" => match &self.conventional {
                Some(grid) => (0., f(grid.cleared())),
                None => (0., f(self.transfers.as_ref()?.cleared())),
            },

            "rest_init" => {
                let bounds = [a[5], a[6], a[7], a[8]];
                let (nx, ny) = (size(a[0]), size(a[1]));
                self.rest = RestStock::new(nx, ny, p(2), a[4], bounds, a[9], a[10]);
                yes(self.rest.is_some())
            }
            "rest_tool" => {
                self.rest.as_mut()?.tool(cutter(a), a[7]);
                done()
            }
            "rest_sweep" => {
                self.rest.as_mut()?.sweep(q(0), q(3), on(6));
                done()
            }
            "rest_stats" => {
                let rest = self.rest.as_mut()?;
                let stats = rest.stats();
                (0., f(&stats).f(rest.heights()))
            }

            "stock_init" => {
                self.stock = CutStock::new(a[0], p(1), p(3));
                yes(self.stock.is_some())
            }
            "parallel_start" => {
                self.staged.clear();
                self.start = a.to_vec();
                if given == 0. {
                    // The kernel refuses before it reads any facet.
                    let facets = vec![[[0.; 3]; 3]; size(a[0])];
                    let order: Vec<u32> = (0..uint(a[0])).collect();
                    return SurfaceIndex::new(&facets, &order, cutter(&a[1..7]), a[7], a[8])
                        .is_none()
                        .then(done);
                }
                yes(true)
            }
            "parallel_append" | "reach_append" => {
                self.staged.extend(doubles(input));
                done()
            }
            "parallel_finish" => {
                let s = &self.start;
                let (facets, order) = (triangles(&self.staged), words(input));
                self.surface = SurfaceIndex::new(&facets, &order, cutter(&s[1..7]), s[7], s[8]);
                self.surface.as_ref()?;
                done()
            }
            "parallel_query" => {
                let surface = self.surface.as_mut()?;
                (0., f(&surface.query(q(0), q(3), uint(a[6]), a[7])))
            }
            "parallel_row" => {
                let (lines, near) = self.surface.as_mut()?.row(p(0), p(2), a[4], on(5));
                let counts = [lines.len() as f64, near as f64];
                (0., f(&counts).f(lines.as_flattened()))
            }
            "parallel_grid_init" => {
                self.support = SupportGrid::new(int(a[0]), int(a[1]), a[2], a[3], on(4));
                yes(self.support.is_some())
            }
            "parallel_grid_append" => yes(self.support.as_mut()?.append(&rows(&doubles(input)))),
            "parallel_grid_cells" => (0., f(self.support.as_ref()?.cells())),
            "parallel_grid_tool" => {
                self.support.as_mut()?.tool(cutter(&a[..6]), a[6], a[7]);
                done()
            }
            "parallel_grid_height" => only(self.support.as_mut()?.height(a[0], a[1])),
            "parallel_grid_heights" => {
                let mut points = rows(&doubles(input));
                points.resize(size(a[1]), [0.; 2]);
                match self.support.as_mut()?.heights(size(a[0]), &points) {
                    Ok(heights) => (heights.len() as f64, f(heights)),
                    Err(code) => only(f64::from(code)),
                }
            }
            "reach_init" => {
                self.staged.clear();
                self.start = a.to_vec();
                if given == 0. {
                    let none = vec![[[0.; 3]; 4]; size(a[0]).min(1)];
                    return ReachIndex::new(&none, cutter(&a[1..7]), a[7])
                        .is_none()
                        .then(done);
                }
                yes(true)
            }
            "reach_build" => {
                let cut =
                    |t: &[f64; 12]| std::array::from_fn(|i| std::array::from_fn(|j| t[3 * i + j]));
                let facets: Vec<_> = rows::<12>(&self.staged).iter().map(cut).collect();
                self.reach = ReachIndex::new(&facets, cutter(&self.start[1..7]), self.start[7]);
                self.reach.as_ref()?;
                done()
            }
            "reach_query" => {
                let v = doubles(&input[..144]);
                let order = words(&input[144..]);
                let at = |i: usize| [v[i], v[i + 1], v[i + 2]];
                let plane = on(10).then(|| ReachPatch {
                    center: at(0),
                    normal: at(3),
                    facet: on(11).then(|| (at(6), [at(9), at(12), at(15)])),
                });
                let mut extents = Bytes::default();
                let sort = |near: &[[f64; 4]], ids: &mut [u32]| {
                    extents = f(near.as_flattened());
                    ids.copy_from_slice(&order);
                };
                let reach = self.reach.as_mut()?;
                let (hit, checks) = reach.query(q(0), a[3], cutter(&a[4..10]), plane, sort);
                (f64::from(2 * checks + u32::from(hit)), extents)
            }
            "z_contour_load" => {
                let mut data = doubles(input);
                data.resize(size(a[0]), 0.);
                self.sections = ContourSections::new(&data, size(a[1]), size(a[4]), a[2], a[3]);
                yes(self.sections.is_some())
            }
            "z_contour_plane" => {
                let lines = self.sections.as_mut()?.plane(a[0]);
                (0., f(lines.as_flattened()))
            }

            "planar_refused" => {
                let n = size(a[1]);
                let refused = if on(0) {
                    !self.planar.load_triangles(&vec![[[0.; 2]; 3]; n], &[])
                } else {
                    !self.planar.load_edges(&vec![[[0.; 2]; 2]; n], &[], false)
                };
                return refused.then(done);
            }
            "planar_build" => {
                let n = size(a[2]);
                let split = input.len() - 4 * n;
                let (data, order) = (doubles(&input[..split]), words(&input[split..]));
                let loaded = if on(0) {
                    self.planar.load_triangles(&flat_triangles(&data), &order)
                } else {
                    let edge = |t: &[f64; 4]| [[t[0], t[1]], [t[2], t[3]]];
                    let edges: Vec<_> = rows::<4>(&data).iter().map(edge).collect();
                    self.planar.load_edges(&edges, &order, on(1))
                };
                return loaded.then(done);
            }
            "planar_select" => {
                self.planar.select(size(a[0]));
                done()
            }
            "planar_inside" => yes(self.planar.inside(a[0], a[1])),
            "planar_query" => {
                let kind = [Query::Point, Query::Cell, Query::Segment][size(a[0])];
                let d = self.planar.query(kind, p(1), p(3), on(5));
                (d, f(&self.planar.info()))
            }
            "planar_wall" => {
                let d = self.planar.wall(p(1), on(0).then(|| p(3)));
                (d, f(&self.planar.info()))
            }
            "planar_sample" => {
                let kind = [Sample::Offset, Sample::Support, Sample::Center][size(a[9])];
                let shape = [size(a[0]), size(a[1])];
                let range = size(a[2])..size(a[3]);
                let checks =
                    self.planar
                        .sample(kind, shape, range, p(4), a[6], p(7), on(10), uint(a[11]));
                (checks.map_or(-1., f64::from), f(&self.planar.info()))
            }
            "planar_field" => match self.planar.field(size(a[0])) {
                Some(field) => (1., f(field)),
                None => done(),
            },
            "planar_offsets" => {
                let values = doubles(input);
                self.planar.field(values.len())?.copy_from_slice(&values);
                match self.planar.offsets(size(a[0]), size(a[1]), a[2], a[3]) {
                    Some(loops) => (loops.len() as f64, f(loops)),
                    None => only(-1.),
                }
            }
            "planar_exposed" | "planar_split" => {
                let found = if name == "planar_split" {
                    self.planar.split(p(0), p(2), a[4], uint(a[5]))
                } else {
                    self.planar.exposed(size(a[0]), size(a[1]), uint(a[2]))
                };
                let found = found.map(<[f64]>::to_vec);
                let info = f(&self.planar.info());
                match found {
                    Some(values) => (values.len() as f64, info.f(&values)),
                    None => (-1., info),
                }
            }
            "planar_validate" => only(f64::from(self.planar.validate(
                size(a[0]),
                size(a[1]),
                size(a[2]),
            ))),

            "assembly_clear" => {
                self.shapes.clear();
                done()
            }
            "assembly_load" => {
                let mut data = flat_triangles(&doubles(input));
                data.resize(size(a[1]), [[0.; 2]; 3]);
                yes(self.shapes.load(size(a[0]), &data))
            }
            "assembly_conflict" => yes(self.shapes.conflict(size(a[0]), size(a[1]), p(2), a[4])),
            "assembly_sweep" => yes(self.shapes.sweep(size(a[0]), p(1), p(3), a[5], on(6))),
            "assembly_mesh" => {
                let mut data = rows(&doubles(input));
                data.resize(size(a[0]), [0.; 9]);
                self.mesh = AssemblyMesh::new(&data);
                yes(self.mesh.is_some())
            }
            "assembly_bounds" => (0., f(&self.mesh.as_mut()?.bounds(a.try_into().ok()?))),
            "assembly_hit" => {
                let basis = a[..9].try_into().ok()?;
                only(self.mesh.as_mut()?.hit(basis, q(9), a[12], a[13], a[14]))
            }

            "vcarve_refused" | "vcarve_load" => {
                let mut data = doubles(input);
                if name == "vcarve_refused" {
                    data.resize(size(a[0]), 0.);
                    return (!self.vcarve.load(&data, 1, [0.; 3], 0., 0., 0., 0.)).then(done);
                }
                yes(self
                    .vcarve
                    .load(&data, size(a[0]), q(1), a[4], a[5], a[6], a[7]))
            }
            "vcarve_topology" => (0., Bytes::default().b(self.vcarve.topology())),
            "vcarve_near" => only(self.vcarve.near(size(a[0])) as f64),
            "vcarve_sample" => match self.vcarve.sample(p(0), p(2)) {
                Tangent::Air => only(0.),
                Tangent::Rejected => only(1.),
                Tangent::Center(at) => (2., f(&at)),
            },
            "vcarve_safe" => yes(self.vcarve.safe(q(0), q(3), on(6))),
            "vcarve_begin_map" => {
                let (nx, ny) = (size(a[3]), size(a[4]));
                yes(self.vcarve.start_map(p(0), a[2], nx, ny))
            }
            "vcarve_paint" => yes(self.vcarve.paint(q(0), q(3))),
            "vcarve_spans" => {
                let spans = self.vcarve.spans();
                (spans.len() as f64, f(spans.as_flattened()))
            }

            "link_motion" => {
                self.motion = Some(LinkMotion::new(q(0), q(3), q(6)));
                done()
            }
            "link_duration" => only(self.motion.as_mut()?.duration(q(0), a[3], a[4], on(5))),
            _ => return stock(self.stock.as_mut()?, name, a, input),
        })
    }
}

fn stock(k: &mut CutStock, name: &str, a: &[f64], input: &[u8]) -> Option<Reply> {
    let p = |i: usize| [a[i], a[i + 1]];
    let pairs = || rows::<2>(&doubles(input));
    Some(match name {
        "set_widths" => {
            k.set_widths(&doubles(input).try_into().ok()?);
            done()
        }
        "set_offsets" => {
            k.set_offsets(&pairs().try_into().ok()?);
            done()
        }
        "set_samples" => {
            let headings: Vec<[[f64; 2]; 20]> = pairs()
                .chunks_exact(20)
                .map(|c| c.try_into().unwrap())
                .collect();
            k.set_samples(&headings.try_into().ok()?);
            done()
        }
        "set_probes" => {
            k.set_probes(&pairs().try_into().ok()?);
            done()
        }
        "set_table" => {
            assert_eq!(input.len(), 8 * HYBRID_TABLE);
            k.hybrid_table().copy_from_slice(&doubles(input));
            done()
        }
        "stock_add" => {
            k.add(p(0), p(2), a[4]);
            done()
        }
        "stock_clear" => yes(k.clear(a[0], a[1])),
        "stock_certifies" => yes(k.certifies(a[0], a[1], a[2])),
        "stock_disk" => yes(k.disk(a[0], a[1], a[2])),
        "stock_witness" => only(f64::from(k.witness(a[0], a[1], a[2]))),
        "stock_axis" => yes(k.axis(p(0), p(2))),
        "stock_nearby" => {
            let ids = k.nearby(a[0], a[1]).to_vec();
            let mut out = Bytes::default().u(&ids);
            for &id in &ids {
                let s = k.sweep(id)?;
                out = out.f(&[s.x, s.y, s.dx, s.dy, s.den, s.r]);
            }
            (ids.len() as f64, out)
        }
        "nominal_init" => {
            k.nominal_init();
            done()
        }
        "nominal_add" => {
            k.nominal_add(p(0), p(2));
            done()
        }
        "nominal_witness" => only(f64::from(k.nominal_witness(a[0], a[1], a[2]))),
        "trial_reset" => {
            k.trial_reset();
            done()
        }
        "trial_contains" => yes(k.trial_contains(a[0], a[1], a[2])),
        "trial_append" => {
            k.trial_append(p(0), p(2));
            done()
        }
        "check_cut" => yes(k.check_cut(
            p(0),
            p(2),
            CutCheck {
                count: uint(a[4]),
                half: a[5],
                angular: a[6],
                limit: int(a[7]),
                radial: a[8],
                trial: a[9] != 0.,
            },
        )),
        "wave_estimate" => only(k.wave_estimate(p(0), p(2), size(a[4]), a[5])),
        "wave_rank" => {
            let list = rows(&doubles(input));
            let ranked = k.wave_rank(p(0), a[2], a[3] != 0., a[4] != 0., &list);
            (ranked.len() as f64, f(ranked))
        }
        "anchors_reset" => {
            k.anchors_reset();
            done()
        }
        "anchors_push" => {
            k.anchors_push(a[0], a[1]);
            done()
        }
        "anchors_len" => only(f64::from(k.anchors_len())),
        "anchors_pop" => only(f64::from(k.anchors_pop(a[0], a[1], a[2], a[3])?)),
        "stock_sweep_clear" => {
            let extra = (a[4] != 0.).then(|| [p(5), p(7)]);
            yes(k.sweep_clear(p(0), p(2), extra))
        }
        "stock_rectangle_clear" => yes(k.rectangle_clear(p(0), p(2), a[4])),
        "stock_link_clear" => yes(k.link_clear(p(0), p(2))),
        "hybrid_turn" => {
            let turn = HybridTurn {
                span: size(a[2]),
                trim: a[3],
                sector: a[4],
                slack: a[5],
                a: p(6),
                b: p(8),
                middle: p(10),
                middle_margin: a[12],
                limit: a[13],
                load: a[14],
            };
            yes(k.hybrid_turn(p(0), turn))
        }
        "hybrid_preserved" => yes(k.hybrid_preserved(p(0), a[2], a[3])),
        _ => return None,
    })
}

/// A summary of the trace, or the first row that differs.
pub fn replay(trace: &[u8]) -> Result<String, String> {
    let mut names: Vec<String> = vec![];
    let mut counts = BTreeMap::new();
    let mut instances: HashMap<u16, Instance> = HashMap::new();
    let (mut at, mut row, mut switches, mut last) = (0, 0, 0, None);
    let word = |at: usize| u32::from_le_bytes(trace[at..at + 4].try_into().unwrap());
    while at < trace.len() {
        if trace[at] == 255 {
            let end = at + 2 + trace[at + 1] as usize;
            names.push(String::from_utf8_lossy(&trace[at + 2..end]).into_owned());
            at = end;
            continue;
        }
        let name = &names[trace[at] as usize];
        let count = trace[at + 1] as usize;
        let id = u16::from_le_bytes([trace[at + 2], trace[at + 3]]);
        let (sent, left, kept) = (word(at + 4) as usize, word(at + 8), word(at + 12) as usize);
        at += 16;
        let values = doubles(&trace[at..at + 8 * (count + 1)]);
        at += 8 * (count + 1);
        let input = &trace[at..at + sent];
        at += sent;
        let expected = &trace[at..at + kept];
        at += kept;
        row += 1;
        switches += u32::from(last.is_some_and(|l| l != id));
        last = Some(id);
        let (given, args) = (values[0], &values[1..]);
        let show = || format!("row {row} instance {id} {name}{args:?}");
        let instance = instances.entry(id).or_default();
        let (result, out) = instance
            .call(name, args, input, given)
            .ok_or_else(|| format!("{}: refused", show()))?;
        let same = result.to_bits() == given.to_bits() || (result.is_nan() && given.is_nan());
        if !same {
            return Err(format!("{}: {result:?} instead of {given:?}", show()));
        }
        if left != u32::MAX {
            let actual = if out.0.len() > 64 {
                out.digest()
            } else {
                out.0.clone()
            };
            if out.0.len() != left as usize || actual != expected {
                return Err(format!("{}: other buffers ({} bytes)", show(), out.0.len()));
            }
        }
        *counts.entry(name.clone()).or_insert(0) += 1;
    }
    let list: Vec<_> = counts.iter().map(|(k, n)| format!("\"{k}\":{n}")).collect();
    Ok(format!(
        "{{\"rows\":{row},\"instances\":{},\"switches\":{switches},\"counts\":{{{}}}}}",
        instances.len(),
        list.join(",")
    ))
}

/// The edge lengths of `drawing_topology`, which no exported function reaches.
/// Both targets must give the same digest. The second number counts the values
/// where the system function of this target differs.
pub fn lengths() -> String {
    let mut seed = 0x1310_f5a1_77c3_9d2b_u64;
    let mut next = || {
        seed ^= seed << 13;
        seed ^= seed >> 7;
        seed ^= seed << 17;
        seed
    };
    let (mut sum, mut other) = (0xcbf2_9ce4_8422_2325_u64, 0);
    for i in 0..4_000_000_usize {
        let mut value = || {
            let bits = next();
            if i % 4 == 0 {
                // Any exponent, infinity and NaN.
                f64::from_bits(bits)
            } else if i % 4 == 1 {
                // Close exponents, subnormal numbers and overflow included.
                let base = [0, 1, 54, 1023, 2045][i % 5];
                let exponent = (base + (bits >> 52) % 30).min(2046);
                f64::from_bits(exponent << 52 | bits & ((1 << 52) - 1))
            } else if i % 4 == 2 {
                // Small integers: exact lengths and ties.
                (bits >> 37) as f64
            } else {
                // Drawing coordinates in millimetres.
                (bits >> 11) as f64 / (1_u64 << 53) as f64 * 400. - 200.
            }
        };
        let (x, y) = (value(), if i % 97 == 0 { 0. } else { value() });
        let length = drawing_length(x, y);
        let system = std::hint::black_box(x).hypot(y);
        let bits = if length.is_nan() { 1 } else { length.to_bits() };
        other += u32::from(length != system && !length.is_nan());
        sum = (sum ^ bits).wrapping_mul(0x0100_0000_01b3).rotate_left(7);
    }
    format!("{{\"lengths\":\"{sum:016x}\",\"system\":{other}}}")
}

#[allow(dead_code)]
fn main() {
    let mut failed = false;
    println!("{}", lengths());
    for path in std::env::args().skip(1) {
        let trace = std::fs::read(&path).expect("trace file");
        match replay(&trace) {
            Ok(summary) => println!("{summary}"),
            Err(difference) => {
                println!("null");
                eprintln!("{path}: {difference}");
                failed = true;
            }
        }
    }
    std::process::exit(i32::from(failed));
}
