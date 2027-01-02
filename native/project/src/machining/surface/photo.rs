//! photo-vcarve.js and photo-finish.js. The source image is kept by the
//! document. Calculation reads only the bounded luminance/alpha grid.
use super::*;
use crate::imports::{decode_base64, trig};
use crate::machining::holes::tan;
#[path = "tones.rs"]
mod tones;

struct Raster {
    cols: usize,
    rows: usize,
    width: f64,
    height: f64,
    depth: f64,
    spacing: f64,
    slope: f64,
    radius: f64,
    tip: f64,
    values: Vec<f64>,
    mask: bool,
}

fn natural(value: &Value, zero: bool) -> Option<usize> {
    value
        .as_f64()
        .filter(|n| n.fract() == 0. && *n >= if zero { 0. } else { 1. } && *n <= 32000000.)
        .map(|n| n as usize)
}

fn dimensions(f: &Value) -> Checked<(usize, usize, f64, f64)> {
    let bad = "Dimensões da foto inválidas.";
    let crop = "O recorte deve ficar dentro da imagem original.";
    let w = natural(&f["sourceWidth"], false).ok_or(bad)?;
    let h = natural(&f["sourceHeight"], false).ok_or(bad)?;
    let width = number(&f["widthMM"]);
    if w.saturating_mul(h) > 32000000 || !(0.001..=2000.).contains(&width) {
        return Err(bad.into());
    }
    let c = &f["crop"];
    let cw = natural(&c["w"], false).ok_or(crop)?;
    let ch = natural(&c["h"], false).ok_or(crop)?;
    if natural(&c["x"], true).ok_or(crop)? + cw > w || natural(&c["y"], true).ok_or(crop)? + ch > h
    {
        return Err(crop.into());
    }
    let height = width * ch as f64 / cw as f64;
    if !(0.001..=2000.).contains(&height) {
        return Err("A altura da área de gravação deve ficar entre 0,001 e 2000 mm.".into());
    }
    let scale = (512. / cw.max(ch) as f64).min(1.);
    let [cols, rows] = [cw, ch].map(|n| (n as f64 * scale).round().max(2.) as usize);
    if natural(&f["cols"], false) != Some(cols) || natural(&f["rows"], false) != Some(rows) {
        return Err("Grade da foto incompatível com o recorte.".into());
    }
    Ok((cols, rows, width, height))
}

fn groove(p: &Value, available: f64) -> Checked<Value> {
    let f = &p["photo"];
    let mut depth = number(&p["depth"]);
    let (tip, dia, flute) = (
        number(&p["tipDiameter"]),
        number(&p["diameter"]),
        number(&p["flute"]),
    );
    let slope = 2. * tan(number(&p["vAngle"]) * std::f64::consts::PI / 360.);
    let max = if f.get("finish").is_some() {
        2000.
    } else {
        flute.min((dia - tip) / slope)
    };
    if depth < 0.001 || depth > max + 1e-9 {
        return Err(
            "A profundidade máxima deve respeitar o corte útil e o diâmetro máximo do V.".into(),
        );
    }
    let up = |z: f64| (z * 1000. - 1e-8).ceil() / 1000.;
    let down = |z: f64| (z * 1000. + 1e-8).floor() / 1000.;
    let mut spacing = number(&f["spacing"]);
    let mut loss = 0.;
    let mut minimum = None;
    if let Some(opts) = f.get("finish") {
        if number(&opts["version"]) != 1.
            || !matches!(opts["mode"].as_str(), Some("p1" | "p2"))
            || !matches!(opts["lock"].as_str(), Some("spacing" | "depth"))
            || !opts["filter"].is_boolean()
            || !opts["protect"].is_boolean()
        {
            return Err("Perfil de gravação da foto inválido.".into());
        }
        let [reserve, ze, te, min] =
            ["reserve", "zError", "tipError", "minDepth"].map(|k| number(&opts[k]));
        if min < 0.001
            || ![reserve, ze, te, min]
                .iter()
                .all(|v| (0.0..=2000.).contains(v))
        {
            return Err("Confira a reserva, as tolerâncias e o corte mínimo da foto.".into());
        }
        loss = te + ze * slope + 0.002;
        let stock = flute.min(available).min((dia - tip - te) / slope) - ze;
        let tool = down(depth.min(stock));
        let required = up(tip + up(min) * slope + loss + reserve);
        minimum = Some(required);
        let too_wide = "O passo calculado excede a área permitida. Reduza a profundidade.";
        if tool < min {
            return Err(
                "O corte mínimo não cabe no limite de profundidade, na fresa ou no bloco.".into(),
            );
        }
        if opts["lock"] == "spacing" {
            depth = down(tool.min((spacing - tip - loss - reserve) / slope));
            if depth < min {
                if required > 2000. {
                    return Err(too_wide.into());
                }
                return Err(format!(concat!("O passo não comporta a ponta e a reserva. Aumente o passo ou fixe a profundidade. ",
                    "Passo mínimo necessário · {} mm"),required));
            }
        } else {
            if depth > stock + 1e-9 {
                return Err("A profundidade fixa excede o limite da ferramenta ou do bloco com a margem de erro.".into());
            }
            depth = tool;
            spacing = spacing.max(up(tip + depth * slope + loss + reserve));
            if spacing > 2000. {
                return Err(too_wide.into());
            }
        }
    }
    let width = tip + depth * slope;
    let gap = spacing - width;
    let mut g = json!({"depth":depth,"spacing":spacing,"width":width,"gap":gap,"worstGap":gap-loss,
        "coverage":(width/spacing).min(1.),"slope":slope});
    if let Some(m) = minimum {
        g["minimumSpacing"] = json!(m);
    }
    Ok(g)
}

impl Raster {
    fn radius_at(&self, z: f64) -> f64 {
        self.radius
            .min(self.tip / 2. + z.max(0.) * (self.slope / 2.))
    }
    fn at(&self, [x, y]: [f64; 2]) -> f64 {
        let u = (x * (self.cols - 1) as f64 / self.width).clamp(0., (self.cols - 1) as f64);
        let v = ((1. - y / self.height) * (self.rows - 1) as f64).clamp(0., (self.rows - 1) as f64);
        let i = (u.floor() as usize).min(self.cols - 2);
        let j = (v.floor() as usize).min(self.rows - 2);
        let (a, b, k) = (u - i as f64, v - j as f64, j * self.cols + i);
        let line = |q: usize| (1. - a) * self.values[q] + a * self.values[q + 1];
        (1. - b) * line(k) + b * line(k + self.cols)
    }
    fn masked(&self, [x, y]: [f64; 2]) -> bool {
        let i = (x * (self.cols - 1) as f64 / self.width).round() as usize;
        let j = ((1. - y / self.height) * (self.rows - 1) as f64).round() as usize;
        self.mask && self.values[j * self.cols + i] == 0.
    }
}

struct Scan<'a> {
    f: &'a Raster,
    start: [f64; 2],
    axis: [f64; 2],
    top: f64,
    zero: f64,
    row: Vec<Point>,
    paths: Paths,
    anchor: Option<[f64; 2]>,
    last: [f64; 2],
    min: f64,
    max: f64,
    work: usize,
    points: usize,
    peak: f64,
}
impl Scan<'_> {
    fn xy(&self, t: f64) -> [f64; 2] {
        std::array::from_fn(|i| self.start[i] + self.axis[i] * t)
    }
    fn push(&mut self, [t, z]: [f64; 2]) {
        let [x, y] = self.xy(t);
        self.row.push([
            x,
            y,
            self.zero + ((self.top - z - self.zero) * 1000. - 1e-8).ceil() / 1000.,
        ]);
    }
    fn end(&mut self) -> Checked<()> {
        if self.anchor.is_some_and(|q| q[0] != self.last[0]) {
            self.push(self.last);
        }
        if self.row.len() > 1 {
            self.points += self.row.len();
            if self.points > 200000 {
                return Err(
                    "O percurso excede 200 mil pontos. Reduza a área ou aumente o espaçamento."
                        .into(),
                );
            }
            let mut cut = false;
            for point in &self.row {
                if point[2] < self.top - 1e-10 {
                    self.peak = self.peak.max(self.top - point[2]);
                    cut = true;
                }
            }
            if cut {
                self.paths.push(std::mem::take(&mut self.row));
            }
        }
        self.row.clear();
        self.anchor = None;
        self.min = f64::NEG_INFINITY;
        self.max = f64::INFINITY;
        Ok(())
    }
    fn add(&mut self, t: f64, z: f64) {
        if let Some([a, b]) = self.anchor {
            let mut d = (t - a).abs();
            let mut slope = (z - b) / d;
            if slope < self.min || slope > self.max {
                self.push(self.last);
                self.anchor = Some(self.last);
                d = (t - self.last[0]).abs();
                slope = (z - self.last[1]) / d;
                self.min = f64::NEG_INFINITY;
                self.max = f64::INFINITY;
            }
            let delta = 0.005 / (2. * d);
            self.min = self.min.max(slope - delta);
            self.max = self.max.min(slope + delta);
        } else {
            self.anchor = Some([t, z]);
            self.push([t, z]);
        }
        self.last = [t, z];
    }
    fn interval(&mut self, a: f64, b: f64, za: f64, zb: f64) -> Checked<()> {
        self.work += 1;
        if self.work > 1500000 {
            return Err(
                "A área excede o limite de cálculo. Reduza a área ou aumente o espaçamento.".into(),
            );
        }
        let mid = (a + b) / 2.;
        let q = self.xy(mid);
        if self.f.masked(q) {
            return self.end();
        }
        let zm = self.f.at(q);
        if (zm - (za + zb) / 2.).abs() > 0.005 / 2. || (za == 0. && zb == 0. && zm > 0.0005) {
            self.interval(a, mid, za, zm)?;
            return self.interval(mid, b, zm, zb);
        }
        if za.max(zb).max(zm) < 0.0005 {
            return self.end();
        }
        if self.anchor.is_none() {
            self.add(a, za);
        }
        self.add(b, zb);
        Ok(())
    }
    fn line(&mut self, k: i32, r: f64) -> Checked<()> {
        let f = self.f;
        let [dx, dy] = self.axis;
        self.start = [
            f.width / 2. - dy * f64::from(k) * f.spacing,
            f.height / 2. + dx * f64::from(k) * f.spacing,
        ];
        let axes = [
            (self.start[0], dx, f.width, f.cols),
            (self.start[1], dy, f.height, f.rows),
        ];
        let (mut lo, mut hi) = (f64::NEG_INFINITY, f64::INFINITY);
        for (c, d, size, _) in axes {
            if d.abs() < 1e-12 {
                if c < r - 1e-9 || c > size - r + 1e-9 {
                    return Ok(());
                }
                continue;
            }
            let (a, b) = ((r - c) / d, (size - r - c) / d);
            lo = lo.max(a.min(b));
            hi = hi.min(a.max(b));
        }
        if hi - lo < 0.001 {
            return Ok(());
        }
        let mut knots = vec![lo, hi];
        for (c, d, size, n) in axes {
            if d.abs() < 1e-12 {
                continue;
            }
            let mut add = |j: f64| {
                let t = (j * size / (n - 1) as f64 - c) / d;
                if t > lo && t < hi {
                    knots.push(t);
                }
            };
            for j in 1..n - 1 {
                add(j as f64);
            }
            if f.mask {
                for j in 0..n - 1 {
                    add(j as f64 + 0.5);
                }
            }
        }
        knots.sort_by(f64::total_cmp);
        if k % 2 != 0 {
            knots.reverse();
        }
        for pair in knots.windows(2) {
            let (a, b) = (pair[0], pair[1]);
            if (a - b).abs() > 1e-10 {
                self.interval(a, b, f.at(self.xy(a)), f.at(self.xy(b)))?;
            }
        }
        self.end()
    }
}

pub(super) fn calculate(
    model: &Value,
    p: &Value,
    origin: &Origin,
    limits: &mut Value,
    data: &mut Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Paths> {
    let f = &p["photo"];
    let (cols, rows, width, height) = dimensions(f)?;
    let samples = "Amostras da foto inválidas.";
    let pixels = f["pixels"]
        .as_str()
        .filter(|s| s.len() == 4 * (cols * rows * 2).div_ceil(3))
        .ok_or(samples)?;
    let angle = number(&f["angle"]);
    if !(-360.0..=360.).contains(&angle)
        || !(0.01..=2000.).contains(&number(&f["spacing"]))
        || !(0.1..=4.).contains(&number(&f["contrast"]))
        || !f["invert"].is_boolean()
    {
        return Err("Confira ângulo, espaçamento e contraste.".into());
    }
    if p["tool"] != "vbit" {
        return Err("Selecione uma fresa em V.".into());
    }
    let top = number(&p["top"]);
    let zero = origin.position[2];
    let available = top - number(&limits["bottom"]);
    let g = groove(p, available)?;
    let bytes = decode_base64(pixels)
        .filter(|v| v.len() == cols * rows * 2)
        .ok_or(samples)?;
    let mut raster = Raster {
        cols,
        rows,
        width,
        height,
        depth: number(&g["depth"]),
        spacing: number(&g["spacing"]),
        slope: number(&g["slope"]),
        radius: number(&p["diameter"]) / 2.,
        tip: number(&p["tipDiameter"]),
        values: Vec::new(),
        mask: false,
    };
    let rim = f.get("finish").map_or(0., |o| {
        (number(&o["tipError"]) + raster.slope * number(&o["zError"])) / 2.
    });
    let r = raster.radius_at(raster.depth) + 0.0015 + rim;
    if width / 2. - r <= 0. || height / 2. - r <= 0. {
        return Err("O sulco não cabe na área de gravação.".into());
    }
    let (dy, dx) = trig(angle * std::f64::consts::PI / 180.);
    let half = ((dy.abs() * (width / 2. - r) + dx.abs() * (height / 2. - r)) / raster.spacing)
        .floor() as i32;
    if half >= 2500 {
        return Err("Mais de 5000 linhas. Aumente o espaçamento ou reduza a área.".into());
    }
    let protected = tones::fill(&mut raster, f, &bytes, number(&g["coverage"]), cancelled)?;
    raster.mask = raster.values.contains(&0.);
    let mut scan = Scan {
        f: &raster,
        start: [0.; 2],
        axis: [dx, dy],
        top,
        zero,
        row: Vec::new(),
        paths: Vec::new(),
        anchor: None,
        last: [0.; 2],
        min: f64::NEG_INFINITY,
        max: f64::INFINITY,
        work: 0,
        points: 0,
        peak: 0.,
    };
    for k in -half..=half {
        check(cancelled)?;
        scan.line(k, r)?;
    }
    let dims = size(model)?;
    if model["orientation"]
        .as_array()
        .is_some_and(|a| a.iter().any(|v| number(v) % 360. != 0.))
        || width > dims[0] + 1e-8
        || height > dims[1] + 1e-8
    {
        return Err("A área da foto deve caber no bloco plano, sem rotação do modelo.".into());
    }
    if scan.paths.is_empty() {
        return Err("A foto não contém sulcos nestes ajustes.".into());
    }
    if zero + round3(number(&p["safe"]) - zero) <= top
        || top - raster.depth < number(&limits["bottom"]) - 1e-9
        || top > number(&limits["top"]) + 0.001
    {
        return Err("Confira a profundidade, os limites e o Z seguro do bloco.".into());
    }
    limits["stockTop"] = json!(top);
    limits["assumesClearedAbove"] = json!(false);
    data["photoInfo"] = json!({"points":scan.paths.iter().map(Vec::len).sum::<usize>(),"width":width,"height":height,
        "geometry":g,"protectedSamples":protected,"maxWidth":2.*raster.radius_at(scan.peak)});
    Ok(scan.paths)
}
