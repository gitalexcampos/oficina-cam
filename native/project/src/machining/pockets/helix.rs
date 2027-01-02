//! Adaptive 2D flow for one circular DXF pocket where the helix alone
//! clears every reachable cell outside the tolerance band.
use super::super::holes::slope_for_angle;
use super::*;
use crate::imports::trig;
use crate::machining::indexed::angle::acos;
use std::f64::consts::{FRAC_1_SQRT_2, PI};

const STEPS: usize = 64;
const NO_ROOM: &str = concat!(
    "Não foi encontrado espaço para uma entrada em hélice na cavidade selecionada ",
    "com esta fresa e este sobremetal. Confira a faixa de alturas ou use uma fresa menor."
);

struct Entry {
    center: Point,
    orbit: f64,
    disk: f64,
    relocated: bool,
}

fn fit(scope: &Pocket, r: f64, guard: f64, tolerance: f64, slope: f64, depth: f64) -> Plan<Entry> {
    let (s, c) = trig(PI / 64.);
    let preferred = r * 1.95;
    let requested = (preferred - r + 0.002) / c;
    let minimum = ((tolerance * 0.75 * FRAC_1_SQRT_2 + 0.001 + 0.002) / c)
        .max((depth / 19968. + 0.0015) / (2. * s * slope));
    let nominal = |room: f64| requested >= minimum && requested < r && room >= guard + requested;
    let mut center = scope.seed;
    let mut clearance = scope.room(center);
    let mut distance = 0.;
    if !nominal(clearance) {
        let extent = [scope.high[0] - scope.low[0], scope.high[1] - scope.low[1]];
        let spacing = (r / 4.).max(extent[0] / 80.).max(extent[1] / 80.);
        let [nx, ny] = extent.map(|v| (v / spacing).ceil().max(1.) as usize);
        let mut sample = |q: Point, center: &mut Point| {
            let a = scope.room(q);
            let d = length(q[0] - scope.seed[0], q[1] - scope.seed[1]);
            if a > clearance + 1e-8 || ((a - clearance).abs() <= 1e-8 && d < distance) {
                *center = q;
                clearance = a;
                distance = d;
            }
        };
        for y in 0..ny {
            check(scope.cancelled)?;
            for x in 0..nx {
                sample(
                    [
                        scope.low[0] + extent[0] * (x as f64 + 0.5) / nx as f64,
                        scope.low[1] + extent[1] * (y as f64 + 0.5) / ny as f64,
                    ],
                    &mut center,
                );
            }
        }
        let mut step = spacing / 2.;
        while step >= 0.01 {
            let [x, y] = center;
            for dx in [-step, 0., step] {
                for dy in [-step, 0., step] {
                    sample([x + dx, y + dy], &mut center);
                }
            }
            step /= 2.;
        }
    }
    let disk = if nominal(clearance) {
        preferred
    } else {
        let orbit = requested.min(r - 0.001).min(clearance - guard - 0.001);
        if orbit < minimum + 1e-8 {
            return Err(NO_ROOM.into());
        }
        r + orbit * c - 0.002
    };
    let orbit = (disk - r + 0.002) / c;
    if orbit <= 0. || orbit >= r || clearance < r + orbit + n(scope.p, "allowance") + 0.003 {
        return Err("No valid helical entry fits at this center with the given tool, ramp angle and allowance.".into());
    }
    Ok(Entry {
        center,
        orbit,
        disk,
        relocated: center != scope.seed,
    })
}

struct Axis {
    start: f64,
    step: f64,
    n: usize,
}
fn axis(scope: &Pocket, i: usize, guard: f64, tolerance: f64) -> Plan<Axis> {
    let base = scope.origin.position[i];
    let pitch = (tolerance * 0.75 * 1000.).floor();
    if pitch < 1. {
        return Err("Tolerância inferior à resolução de exportação.".into());
    }
    let lo = base + ((scope.low[i] + guard - base) * 1000. - 1e-8).ceil() / 1000.;
    let span = ((scope.high[i] - guard - lo) * 1000. + 1e-8).floor();
    if span <= 0. {
        return Err("A fresa não cabe na cavidade.".into());
    }
    if pitch > 50000. {
        return Err(OUTSIDE.into());
    }
    let mut h = pitch;
    for k in (((pitch * 0.9).ceil() as usize)..pitch as usize).rev() {
        if span % (k as f64) < span % h {
            h = k as f64;
        }
    }
    let step = h / 1000.;
    let pad = (guard / step).ceil();
    let n = ((span / h).floor() + 2. * pad + 1.) as usize;
    Ok(Axis {
        start: lo - pad * step,
        step,
        n,
    })
}

// In a convex pocket each row of cutter centers is a single interval.
// Stamp the disk cross sections of that run into the reachability grid,
// then compare physical stock and stock outside tolerance independently.
fn certified_pilot(
    scope: &Pocket,
    entry: &Entry,
    r: f64,
    guard: f64,
    tolerance: f64,
) -> Plan<Point> {
    let Axis {
        start: x0,
        step: hx,
        n: nx,
    } = axis(scope, 0, guard, tolerance)?;
    let Axis {
        start: y0,
        step: hy,
        n: ny,
    } = axis(scope, 1, guard, tolerance)?;
    if nx.saturating_mul(ny) > 80000 || r / hy > ny as f64 {
        return Err(OUTSIDE.into());
    }
    let mut marks = vec![0i32; (nx + 1) * ny];
    let reach = (r / hy).floor() as usize;
    let point = |x: usize, y: usize| [x0 + x as f64 * hx, y0 + y as f64 * hy];
    let mut best = f64::INFINITY;
    let mut root = None;
    for y in 0..ny {
        check(scope.cancelled)?;
        let mut first = nx;
        let mut last = 0;
        for x in 0..nx {
            let q = point(x, y);
            if scope.room(q) < guard - 1e-9 {
                continue;
            }
            first = first.min(x);
            last = x;
            let d = length(q[0] - entry.center[0], q[1] - entry.center[1]);
            if d < best && d + r <= entry.disk + 1e-9 {
                root = Some(q);
                best = d;
            }
        }
        if first == nx {
            continue;
        }
        for j in y.saturating_sub(reach)..=(y + reach).min(ny - 1) {
            let offset = y.abs_diff(j) as f64 * hy;
            let half = ((r * r - offset * offset).max(0.).sqrt() / hx).floor() as usize;
            marks[j * (nx + 1) + first.saturating_sub(half)] += 1;
            marks[j * (nx + 1) + (last + half + 1).min(nx)] -= 1;
        }
    }
    let root=root.ok_or("The planning grid could not reach the verified pilot. Reduce tolerance or provide a wider opening.")?;
    let band = entry.disk + (tolerance - hx.max(hy) * 0.4);
    let mut target = 0;
    let mut remaining = 0;
    for y in 0..ny {
        check(scope.cancelled)?;
        let mut active = 0;
        for x in 0..nx {
            active += marks[y * (nx + 1) + x];
            if active == 0 {
                continue;
            }
            target += 1;
            let q = point(x, y);
            let dx = q[0] - entry.center[0];
            let dy = q[1] - entry.center[1];
            let gap = dx * dx + dy * dy;
            if gap > band * band + 1e-8 {
                return Err(OUTSIDE.into());
            }
            if gap > entry.disk * entry.disk + 1e-8 {
                remaining += 1;
            }
        }
    }
    if remaining as f64 > target as f64 * 0.0025 {
        verify_empty_wave(scope, entry, r, guard, tolerance, root)?;
    }
    Ok(root)
}

fn lattice(v: f64, base: f64) -> f64 {
    let u = (v - base) * 1000.;
    let lo = u.floor();
    base + (lo + if u - lo >= 0.5 { 1. } else { 0. }) / 1000.
}

// coverageLedger.complete() asks the planner to try another front even
// when all remaining cells are already within tolerance. Enumerate all
// opening anchors, lengths and bearings of traceAdaptive2DWave, including
// anchors the JS index could deduplicate. With no earlier cuts the cleared
// stock is one disk. If it contains every admissible candidate capsule,
// every engagement probe at the midpoint and endpoint sees cleared stock
// and the wave stops with zero cuts. Anything else needs the full planner.
fn verify_empty_wave(
    scope: &Pocket,
    e: &Entry,
    r: f64,
    guard: f64,
    tolerance: f64,
    root: Point,
) -> Plan<()> {
    let pitch = (r * 0.55).min((tolerance * 2.).max(n(scope.p, "step") * 0.62));
    let lengths = [pitch, pitch * 0.55, (pitch * 0.30).min(tolerance * 0.70)];
    let base = scope.origin.position;
    let shift = |a: Point, heading: i32, d: f64| {
        let (s, c) = trig(heading as f64 * (2. * PI / 32.));
        [
            lattice(a[0] + d * c, base[0]),
            lattice(a[1] + d * s, base[1]),
        ]
    };
    let cleared = |q: Point| length(q[0] - e.center[0], q[1] - e.center[1]) + r < e.disk - 1e-8;
    for i in 0..=32 {
        check(scope.cancelled)?;
        let a = if i == 32 {
            [lattice(root[0], base[0]), lattice(root[1], base[1])]
        } else {
            shift(e.center, i, e.disk - r - 0.006)
        };
        if !cleared(a) {
            return Err(OUTSIDE.into());
        }
        for d in lengths {
            for turn in [
                0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 8, -8, 10, -10, 12, -12, 16,
            ] {
                let b = shift(a, (i + 8 + turn + 32) % 32, d);
                if !cleared(b) && scope.room(b) >= guard - 1e-8 {
                    return Err(OUTSIDE.into());
                }
            }
        }
    }
    Ok(())
}

pub(super) fn plan(scope: &Pocket) -> Plan<Value> {
    let p = scope.p;
    let r = n(p, "diameter") / 2.;
    let step = n(p, "step");
    if step > r {
        return Err("No Adaptativo 2D, a carga ótima deve ser maior que zero e até metade do diâmetro da fresa.".into());
    }
    let requested = field(p, "meshTolerance", 0.24);
    if !requested.is_finite() || requested <= 0. {
        return Err("Informe uma tolerância do percurso maior que zero.".into());
    }
    let minimum = r * (1. - trig(12. * PI / 180.).1);
    if step < minimum {
        return Err(format!(
            "Carga ótima insuficiente para esta fresa. Carga ótima mínima · {:.3} mm.",
            (minimum * 1000.).ceil() / 1000.
        ));
    }
    let tolerance = requested.min(r / 4.).min(step / 2.);
    let mut limits = scope.limits.clone();
    if scope.lower != n(&limits, "bottom") {
        limits["enabled"] = json!(true);
        limits["bottom"] = json!(scope.lower);
    }
    if n(&limits, "top") < n(&limits, "stockTop") - 1e-9 {
        return Err(
            "A entrada helicoidal experimental exige o topo do bloco como limite superior.".into(),
        );
    }
    let base = scope.origin.position;
    let ceil_z = |z: f64| base[2] + ((z - base[2]) * 1000. - 1e-8).ceil() / 1000.;
    let snap = |v: f64, i: usize| lattice(v, base[i]);
    let top = ceil_z(n(&limits, "stockTop"));
    let bottom = ceil_z(scope.lower);
    let safe = ceil_z(n(p, "safe"));
    if bottom >= top - 0.001 + 1e-9 {
        return Err("O sobremetal e os limites Z não deixam profundidade útil na cavidade.".into());
    }
    if n(p, "flute") + 1e-9 < top - bottom {
        return Err(OUTSIDE.into());
    }
    let angle = field(p, "adaptive2dRampAngle", 4.);
    if !(angle > 0. && angle <= 10.) {
        return Err("Ângulo da hélice do Adaptativo 2D deve ser maior que zero e até 10°.".into());
    }
    let segments = scope.model["dxf"]["segments"].as_array().ok_or(OUTSIDE)?;
    if segments.len() != 1 || segments[0]["full"] != true || scope.ring.len() > 512 {
        return Err(OUTSIDE.into());
    }
    // Endpoint checks certify the complete chord only for convex insets.
    for (i, a) in scope.ring.iter().enumerate() {
        let b = scope.ring[(i + 1) % scope.ring.len()];
        if scope
            .ring
            .iter()
            .any(|q| (b[0] - a[0]) * (q[1] - a[1]) < (b[1] - a[1]) * (q[0] - a[0]))
        {
            return Err(OUTSIDE.into());
        }
    }
    let guard = r + n(p, "allowance") + 0.003;
    let stepdown = (n(p, "depth") * 1000. + 1e-8).floor() / 1000.;
    let slope = slope_for_angle(2. * angle);
    let e = fit(
        scope,
        r,
        guard,
        tolerance,
        slope,
        stepdown.min(top - bottom),
    )?;
    if safe <= top {
        return Err("Invalid Adaptive 2D cutting parameters.".into());
    }
    let count = ((top - bottom) / stepdown - 1e-10).ceil();
    if !(1.0..=1000.).contains(&count) {
        return Err("Too many Adaptive 2D layers.".into());
    }
    let root = certified_pilot(scope, &e, r, guard, tolerance)?;
    let root = [snap(root[0], 0), snap(root[1], 1)];
    let mut polygon = [[0.; 2]; STEPS];
    for (i, q) in polygon.iter_mut().enumerate() {
        let (s, c) = trig(-(i as f64) * 2. * PI / 64.);
        *q = [
            snap(e.center[0] + e.orbit * c, 0),
            snap(e.center[1] + e.orbit * s, 1),
        ];
    }
    let pitch = 64. * (2. * e.orbit * trig(PI / 64.).0 * slope - 0.0015);
    let mut paths = vec![];
    let mut heights = vec![];
    let mut feeds = vec![];
    let mut ends = vec![];
    let mut layers = vec![];
    let mut from = top;
    let mut total = 0;
    for layer in 1..=count as usize {
        check(scope.cancelled)?;
        let z = snap(bottom.max(top - layer as f64 * stepdown), 2);
        let turns = ((from - z) / pitch).ceil().max(1.);
        if turns * 64. > 20000. {
            return Err("Helical entry exceeds its move limit.".into());
        }
        let moves = turns as usize * STEPS;
        total += moves + STEPS + 2;
        if total > 200000 {
            return Err(OUTSIDE.into());
        }
        let mut row: Vec<Pose> = vec![];
        let mut row_feeds = vec![Value::Null];
        for i in 0..=moves + STEPS + 1 {
            if i % 64 == 0 {
                check(scope.cancelled)?;
            }
            let transit = i > moves + STEPS;
            let q = if transit { root } else { polygon[i % STEPS] };
            let h = if i == 0 {
                from
            } else if i < moves {
                snap(from + (z - from) * i as f64 / moves as f64, 2)
            } else {
                z
            };
            let to = snapped(&scope.origin, [q[0], q[1], h]);
            if scope.room([to[0], to[1]]) < r + n(p, "allowance") + 0.002 - 1e-9 {
                return Err("Entrada, corte ou ligação do Adaptativo 2D intercepta uma parede, ilha ou detalhe do modelo.".into());
            }
            if let Some(&a) = row.last() {
                if to == a {
                    continue;
                }
                if !transit {
                    if a[2] - to[2] > length(to[0] - a[0], to[1] - a[1]) * slope + 1e-9 {
                        return Err("A hélice arredondada excede o ângulo de entrada.".into());
                    }
                    row_feeds.push(p["plunge"].clone());
                }
            }
            row.push(to);
        }
        ends.push(row_feeds.len() - 1);
        heights.push(row[0][2]);
        layers.push(row.last().unwrap()[2]);
        feeds.push(row_feeds);
        paths.push(row);
        from = z;
    }
    let mut output = p.clone();
    output["safe"] = json!(safe);
    output["pathControl"] = json!("exact");
    let mut info = json!({"experimental":true,"layers":layers,"clearedLinks":[],"cuttingTransfers":0,
        "circularCuts":0,"circularLength":0,"frontCuts":0,"frontLength":0,"flowCuts":0,"flowLength":0,
        "engagementTargetDegrees":acos(1.-step/r)*180./PI,"entryCenter":e.center,"relocatedEntry":e.relocated,
        "smallerEntry":e.disk<r*1.95,"entryOrbitDiameter":2.*e.orbit,"floorZ":null,"effectiveBottom":bottom,"geometrySource":"dxf"});
    if tolerance < requested {
        info["planningTolerance"] = json!(tolerance);
    }
    Ok(
        json!({"paths":paths,"pathEntryHeights":heights,"pathRampEnds":ends,"pathSegmentFeeds":feeds,"adaptive2d":info,
        "p":output,"origin":super::super::origin_json(&scope.origin),"limits":limits,"modelSize":scope.size,
        "orientation":scope.model["orientation"]}),
    )
}
