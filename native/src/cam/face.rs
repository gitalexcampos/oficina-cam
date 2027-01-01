//! src/cam/engine.js:299-335. Flat end mill, three axes, whole stock only.
//! The caller must validate the setup and tool and resolve the origin, limits,
//! margins and defaults before entering this numerical stage. No safety,
//! motion planning, machine output or project decisions are made here.

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Axis {
    X,
    Y,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Pattern {
    Zigzag,
    Oneway,
}

#[derive(Clone, Copy, Debug)]
pub struct ExtraPasses {
    pub count: f64,
    pub depth: f64,
    pub flute: f64,
}

#[derive(Clone, Copy, Debug)]
pub struct FlatStockFace {
    pub size_xy: [f64; 2],
    pub stock_margin: [f64; 2],
    pub face_margin: [f64; 2],
    pub top: f64,
    pub origin_z: f64,
    pub bottom_limit: f64,
    pub safe: f64,
    pub extra: Option<ExtraPasses>,
    pub direction: Axis,
    /// Model axis of work X. Both signs select the same lane layout.
    pub origin_axis_x: Axis,
    pub diameter: f64,
    pub step: f64,
    pub extension: f64,
    pub pattern: Pattern,
}

#[derive(Debug, PartialEq)]
pub struct FacePasses {
    pub top: f64,
    pub target: f64,
    pub levels: Vec<f64>,
    pub extra_passes: usize,
    pub stepdown: f64,
    pub removed: f64,
    pub margin: [f64; 2],
    pub rounding_lift: f64,
}

#[derive(Debug, PartialEq)]
pub struct FaceSweep {
    pub passes: FacePasses,
    pub offset: f64,
    pub extension: f64,
    pub lanes: usize,
    pub cut_passes: usize,
    pub paths: Vec<Vec<[f64; 3]>>,
}

// JS Math.round ties go towards +infinity, including -0 for [-0.5, 0).
fn round_level(value: f64) -> f64 {
    let floor = value.floor();
    if value - floor < 0.5 {
        floor
    } else {
        (floor + 1.0).copysign(value)
    }
}

pub fn resolve_face_passes(input: &FlatStockFace) -> Result<FacePasses, &'static str> {
    let z = input.origin_z;
    let top = input
        .top
        .max(z + ((input.top - z) * 1000.0 - 1e-8).ceil() / 1000.0);
    if !input
        .face_margin
        .iter()
        .all(|v| (0.0..=10000.0).contains(v))
    {
        return Err("As margens externas X e Y do faceamento devem ficar entre 0 e 10000 mm.");
    }
    let (extra_passes, stepdown) = if let Some(extra) = input.extra {
        if !(1.0..=100000.0).contains(&extra.count) || extra.count.fract() != 0.0 {
            return Err("Passagens extras do faceamento: informe um número inteiro de 1 a 100000.");
        }
        const DEPTH: &str =
            "A descida máxima por camada do faceamento deve ser pelo menos 0,001 mm.";
        if !(0.001..=1000000.0).contains(&extra.depth) {
            return Err(DEPTH);
        }
        if extra.depth > extra.flute + 1e-9 {
            return Err("A descida máxima por camada não pode superar o Corte útil da fresa.");
        }
        let step = (extra.depth * 1000.0 + 1e-8).floor() / 1000.0;
        if step < 0.001 {
            return Err(DEPTH);
        }
        (extra.count as usize, step)
    } else {
        (0, 0.0)
    };
    let at = |i: usize| z + round_level((top - z - i as f64 * stepdown) * 1000.0) / 1000.0;
    let target = if extra_passes == 0 {
        top
    } else {
        at(extra_passes)
    };
    if target < input.bottom_limit - 1e-9 {
        return Err(concat!(
            "As passagens extras do faceamento ultrapassam o limite inferior. ",
            "Reduza a quantidade de passagens ou a descida máxima por camada."
        ));
    }
    if 4 * (extra_passes + 1) > 350000 {
        return Err("Faceamento excede 350 mil pontos. Reduza a quantidade de passagens extras.");
    }
    let mut levels = Vec::with_capacity(extra_passes + 1);
    levels.push(top);
    levels.extend((1..=extra_passes).map(at));
    Ok(FacePasses {
        top,
        target,
        levels,
        extra_passes,
        stepdown,
        removed: 0.0_f64.max(input.top - target),
        margin: input.face_margin,
        rounding_lift: 0.0_f64.max(top - input.top),
    })
}

pub fn generate_flat_stock_face(input: &FlatStockFace) -> Result<FaceSweep, &'static str> {
    generate_face_until(input, &|| false)
}

/// Check the worker signal during generation. Never return a partial layer.
pub fn generate_face_until(
    input: &FlatStockFace,
    cancelled: &dyn Fn() -> bool,
) -> Result<FaceSweep, &'static str> {
    let passes = resolve_face_passes(input)?;
    if !(0.0..=10000.0).contains(&input.extension) {
        return Err("Confira a extensão e o padrão do faceamento.");
    }
    if input.safe <= passes.top {
        return Err("Z seguro deve ficar acima do plano do faceamento sobre o bloco.");
    }
    let along_x = input.direction == input.origin_axis_x;
    let [width, depth] = input.size_xy;
    let mx = input.stock_margin[0] + passes.margin[0];
    let my = input.stock_margin[1] + passes.margin[1];
    let (along, across, ma, mc) = if along_x {
        (width, depth, mx, my)
    } else {
        (depth, width, my, mx)
    };
    let layers = passes.levels.len();
    let span = across + 2.0 * mc;
    let count = (span / input.step).ceil();
    if !count.is_finite() || 2.0 * (count.max(1.0) + 1.0) * layers as f64 > 350000.0 {
        return Err(concat!(
            "Faceamento excede 350 mil pontos. ",
            "Aumente o passo lateral ou reduza a região e as passagens extras."
        ));
    }
    let rows = count.max(1.0) as usize;
    let extra = input.diameter / 2.0 + input.extension + 0.002;
    let lo = -ma - extra;
    let hi = along + ma + extra;
    let mut paths = Vec::new();
    for &height in &passes.levels {
        let mut pass = Vec::new();
        for row in 0..=rows {
            if cancelled() {
                return Err("cancelled");
            }
            let cross = -mc + span * row as f64 / rows as f64;
            let point = |a| {
                if along_x {
                    [a, cross, height]
                } else {
                    [cross, a, height]
                }
            };
            match input.pattern {
                Pattern::Oneway => paths.push(vec![point(lo), point(hi)]),
                Pattern::Zigzag if row % 2 == 1 => pass.extend([point(hi), point(lo)]),
                Pattern::Zigzag => pass.extend([point(lo), point(hi)]),
            }
        }
        if !pass.is_empty() {
            paths.push(pass);
        }
    }
    Ok(FaceSweep {
        offset: if passes.extra_passes == 0 {
            0.0
        } else {
            passes.target - input.top
        },
        passes,
        extension: input.extension,
        lanes: rows + 1,
        cut_passes: (rows + 1) * layers,
        paths,
    })
}
