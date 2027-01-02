//! Flat, rectangular STL patches. The constant normal gives unit curvature
//! weights. Retain the original grid metric, contour interpolation and sweeps.
use super::*;
use oficina_parity::SweepReader;
use std::cmp::Reverse;
use std::collections::{BTreeMap, BinaryHeap};

const GRID_ERROR: &str = "A região excede a malha de amostragem da Crista Constante. Divida a seleção ou aumente a crista-alvo.";
const NO_CUT: &str = "Nenhuma passada da Crista Constante pôde ser validada. Confira a região, as alturas e a fresa.";
type XY = [f64; 2];

struct Grid {
    nx: usize,
    ny: usize,
    h: f64,
    x0: f64,
    y0: f64,
    field: Vec<f64>,
}

pub(super) fn rectangle(source: &[[Point; 3]]) -> Checked<([XY; 2], f64)> {
    let [first, second] = source else {
        return Err(OUTSIDE.into());
    };
    let mut lo = [f64::INFINITY; 2];
    let mut hi = [f64::NEG_INFINITY; 2];
    let z = first[0][2];
    for q in source.iter().flatten() {
        if q[2] != z {
            return Err(OUTSIDE.into());
        }
        for i in 0..2 {
            lo[i] = lo[i].min(q[i]);
            hi[i] = hi[i].max(q[i]);
        }
    }
    let mut shared = 0;
    for [x, y] in [lo, hi, [lo[0], hi[1]], [hi[0], lo[1]]] {
        let a = first.contains(&[x, y, z]);
        let b = second.contains(&[x, y, z]);
        if !a && !b {
            return Err(OUTSIDE.into());
        }
        if a && b {
            shared += if x == lo[0] { 1 } else { 2 };
        }
    }
    let common: Vec<_> = first.iter().filter(|q| second.contains(q)).collect();
    if shared != 3
        || common.len() != 2
        || common[0][0] == common[1][0]
        || common[0][1] == common[1][1]
    {
        return Err(OUTSIDE.into());
    }
    Ok(([lo, hi], z))
}

impl Grid {
    /// projectedGrid. `bounds` are those of the clipped facets, whose last
    /// bit can differ from the limits of the area.
    fn new(
        bounds: [XY; 2],
        limit: XY,
        h: f64,
        spacing: f64,
        cancelled: &dyn Fn() -> bool,
    ) -> Checked<(Self, f64)> {
        let [lo, hi] = bounds;
        let x0 = lo[0] - h;
        let y0 = lo[1] - h;
        let [nx, ny] = [0, 1].map(|i| (((hi[i] - lo[i]) / h).ceil() + 3.) as usize);
        if nx.saturating_mul(ny) > 260000 {
            return Err(GRID_ERROR.into());
        }
        let mut field = vec![0.; nx * ny];
        let mut heap = BinaryHeap::new();
        for y in 1..ny - 1 {
            for x in 1..nx - 1 {
                if x0 + x as f64 * h <= limit[0] + 1e-8 && y0 + y as f64 * h <= limit[1] + 1e-8 {
                    field[y * nx + x] = f64::INFINITY;
                }
            }
        }
        let neighbors = |i: usize| {
            [
                i - 1,
                i + 1,
                i - nx,
                i + nx,
                i - nx - 1,
                i - nx + 1,
                i + nx - 1,
                i + nx + 1,
            ]
        };
        for i in 0..field.len() {
            if field[i] == 0. {
                continue;
            }
            let adj = neighbors(i);
            if adj[..4].iter().any(|&j| field[j] == 0.) {
                field[i] = 0.5 * h / spacing;
                heap.push(Reverse((field[i].to_bits(), i)));
            }
        }
        let mut max = 0f64;
        while let Some(Reverse((d, i))) = heap.pop() {
            if i % 128 == 0 {
                check(cancelled)?;
            }
            let v = f64::from_bits(d);
            if field[i] != v {
                continue;
            }
            max = max.max(v);
            let adj = neighbors(i);
            for (j, &next) in adj.iter().enumerate() {
                if field[next] == 0. {
                    continue;
                }
                if j >= 4 && (field[adj[j % 2]] == 0. || field[adj[2 + (j - 4) / 2]] == 0.) {
                    continue;
                }
                let dist = v + h * (if j >= 4 { std::f64::consts::SQRT_2 } else { 1. }) * 2.
                    / (2. * spacing);
                if dist < field[next] {
                    field[next] = dist;
                    heap.push(Reverse((dist.to_bits(), next)));
                }
            }
        }
        if max > 340. {
            return Err(GRID_ERROR.into());
        }
        Ok((
            Self {
                nx,
                ny,
                h,
                x0,
                y0,
                field,
            },
            max,
        ))
    }

    fn allowed(&self, [x, y, _]: Point) -> bool {
        let (u, v) = ((x - self.x0) / self.h, (y - self.y0) / self.h);
        if u < 0. || v < 0. || u >= (self.nx - 1) as f64 || v >= (self.ny - 1) as f64 {
            return false;
        }
        let i = v.floor() as usize * self.nx + u.floor() as usize;
        [i, i + 1, i + self.nx, i + self.nx + 1]
            .iter()
            .all(|&k| self.field[k] != 0.)
    }

    fn isolines(&self, level: f64, cancelled: &dyn Fn() -> bool) -> Checked<Vec<Vec<XY>>> {
        let mut vertices = BTreeMap::<usize, (XY, Vec<usize>)>::new();
        let mut segments = Vec::new();
        let n = self.nx;
        for y in 0..self.ny - 1 {
            check(cancelled)?;
            for x in 0..n - 1 {
                let a = y * n + x;
                let ids = [a, a + 1, a + n + 1, a + n];
                let v = ids.map(|i| self.field[i]);
                let mut hits = Vec::new();
                for e in 0..4 {
                    let k = (e + 1) % 4;
                    if (v[e] >= level) == (v[k] >= level) {
                        continue;
                    }
                    let t = (level - v[e]) / (v[k] - v[e]);
                    let key = [2 * a, 2 * (a + 1) + 1, 2 * (a + n), 2 * a + 1][e];
                    vertices.entry(key).or_insert_with(|| {
                        let mix = |a: usize, b: usize| {
                            (a as f64 + t * (b as f64 - a as f64) - 0.5) * self.h
                        };
                        (
                            [mix(ids[e] % n, ids[k] % n), mix(ids[e] / n, ids[k] / n)],
                            Vec::new(),
                        )
                    });
                    hits.push(key);
                }
                let mut connect = |i: usize, j: usize| {
                    let edge = [hits[i], hits[j]];
                    for id in edge {
                        vertices.get_mut(&id).unwrap().1.push(segments.len());
                    }
                    segments.push(edge);
                };
                if hits.len() == 2 {
                    connect(0, 1);
                }
                if hits.len() == 4 {
                    if (v[0] >= level) == (v.iter().sum::<f64>() / 4. >= level) {
                        connect(0, 1);
                        connect(2, 3);
                    } else {
                        connect(0, 3);
                        connect(1, 2);
                    }
                }
            }
        }
        let mut used = vec![false; segments.len()];
        let mut loops = Vec::new();
        for i in 0..segments.len() {
            if used[i] {
                continue;
            }
            let start = segments[i][0];
            let mut row = vec![vertices[&start].0];
            let (mut current, mut edge) = (start, i);
            loop {
                used[edge] = true;
                let [a, b] = segments[edge];
                current = if a == current { b } else { a };
                let (point, edges) = &vertices[&current];
                row.push(*point);
                if current == start {
                    break;
                }
                edge=*edges.iter().find(|&&k|!used[k])
                    .ok_or("Contorno aberto na aproximação XY. Ajuste a resolução ou selecione outra face.")?;
            }
            if row.len() > 3 {
                loops.push(row);
            }
        }
        Ok(loops)
    }
}

pub(super) fn calculate(
    source: &[[Point; 3]],
    p: &Value,
    origin: &Origin,
    limits: &Value,
    rect: [XY; 2],
    bounds: [XY; 2],
    readers: &mut [(SweepReader, f64, u64)],
    cancelled: &dyn Fn() -> bool,
) -> Checked<Paths> {
    if p["scallopRefine"] == true {
        return Err(OUTSIDE.into());
    }
    let ([lo, hi], z) = rectangle(source)?;
    if (0..2).any(|i| lo[i] > rect[0][i] || hi[i] < rect[1][i]) {
        return Err(OUTSIDE.into());
    }
    let radius = number(&p["diameter"]) / 2.;
    let target = number(&p["scallopHeight"]);
    let spacing = 2. * (target * (2. * radius - target)).sqrt();
    let h = 0.24f64
        .min(spacing / 4.)
        .min((radius * number(&p["meshTolerance"])).sqrt())
        .max(0.023);
    let (grid, max) = Grid::new(bounds, rect[1], h, spacing, cancelled)?;
    let [ox, oy, oz] = origin.position;
    let height = z + 0.004 - readers[0].1;
    let center = oz + ((number(&limits["bottom"]).max(height + 0.001) - oz) * 1000.).ceil() / 1000.;
    if center > number(&limits["top"]) + 1e-8 {
        return Err(NO_CUT.into());
    }
    let mut level = (max * 0.95).min(0.34f64.max(h / spacing * 1.34));
    let mut positions = Vec::new();
    while level < max {
        positions.push(level);
        level += 0.84;
    }
    if max - positions.last().copied().unwrap_or(0.) > 0.46 {
        positions.push(max - 0.19);
    }
    let mut paths = Vec::new();
    let mut checks = 0;
    for level in positions {
        for line in grid.isolines(level, cancelled)? {
            let mut row = Vec::new();
            for [u, v] in line {
                let q = [
                    ox + round3(u + grid.x0 + h / 2. - ox),
                    oy + round3(v + grid.y0 + h / 2. - oy),
                    center,
                ];
                if !grid.allowed(q) {
                    if row.len() > 1 {
                        paths.push(std::mem::take(&mut row));
                    }
                    row.clear();
                    continue;
                }
                if let Some(&a) = row.last() {
                    let a: Point = a;
                    if length([a[0] - q[0], a[1] - q[1]]) < 1e-8 {
                        continue;
                    }
                    checks += 1;
                    if checks > 280000 {
                        return Err(
                            "A verificação da Crista Constante excedeu o limite. Divida a seleção."
                                .into(),
                        );
                    }
                    let mid = std::array::from_fn(|i| a[i] + (q[i] - a[i]) * 0.5);
                    if !grid.allowed(mid)
                        || [a, q].iter().any(|v| {
                            (0..2).any(|i| v[i] - rect[0][i] <= 1e-8 || rect[1][i] - v[i] <= 1e-8)
                        })
                        || mid[2] - height > number(&p["meshTolerance"])
                    {
                        return Err(OUTSIDE.into());
                    }
                    for (reader, offset, visits) in readers.iter_mut() {
                        let at = |[x, y, z]: Point| [x, y, z + *offset];
                        let (violation, count) = reader.violation(at(a), at(q)).ok_or(OUTSIDE)?;
                        *visits += u64::from(count);
                        if *visits > 15000000 || violation > 0. {
                            return Err(OUTSIDE.into());
                        }
                    }
                }
                row.push(q);
            }
            if row.len() > 1 {
                paths.push(row);
            }
        }
    }
    if paths.is_empty() {
        return Err(NO_CUT.into());
    }
    Ok(paths)
}
