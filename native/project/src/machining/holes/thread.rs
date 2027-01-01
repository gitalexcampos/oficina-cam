//! Thread mill geometry and standards from thread-mill.js,
//! thread-standards.js and hole-milling.js.
use super::*;
use crate::imports::trig;
use helix::{feed, Paths, Row};

pub(super) fn selection(p: &Value) -> Result<()> {
    let key = p["threadSize"].as_str().unwrap_or("");
    let standard = p["threadStandard"].as_str().unwrap_or("");
    if p.get("threadStandard").is_none() || standard == "custom" {
        return Ok(());
    }
    let matches = |d: f64, pitch: f64| {
        (d - n(p, "threadDiameter")).abs() <= 1e-8 && (pitch - n(p, "threadPitch")).abs() <= 1e-8
    };
    let metric = |sizes: &[(u32, f64)]| {
        sizes
            .iter()
            .any(|&(d, pitch)| key == format!("M{d}x{pitch}") && matches(d as f64, pitch))
    };
    let inch = |threads: &[u32; 20]| {
        let fractions = [
            "#0", "#1", "#2", "#3", "#4", "#5", "#6", "#8", "#10", "#12", "1/4", "5/16", "3/8",
            "7/16", "1/2", "9/16", "5/8", "3/4", "7/8", "1",
        ];
        let sizes = [
            60., 73., 86., 99., 112., 125., 138., 164., 190., 216., 250., 312.5, 375., 437.5, 500.,
            562.5, 625., 750., 875., 1000.,
        ];
        threads.iter().enumerate().any(|(i, &tpi)| {
            tpi != 0
                && key == format!("{}-{tpi}", fractions[i])
                && matches(sizes[i] * 25.4 / 1000., 25.4 / tpi as f64)
        })
    };
    let ok = match standard {
        "iso" => metric(&[
            (3, 0.5),
            (4, 0.7),
            (5, 0.8),
            (6, 1.),
            (8, 1.25),
            (10, 1.5),
            (12, 1.75),
            (14, 2.),
            (16, 2.),
            (18, 2.5),
            (20, 2.5),
            (22, 2.5),
            (24, 3.),
        ]),
        "fine" => metric(&[
            (5, 0.5),
            (6, 0.75),
            (8, 0.75),
            (8, 1.),
            (10, 1.),
            (10, 1.25),
            (12, 1.),
            (12, 1.25),
            (12, 1.5),
            (14, 1.5),
            (16, 1.5),
            (18, 1.5),
            (20, 1.5),
        ]),
        "unc" => inch(&[
            0, 64, 56, 48, 40, 40, 32, 32, 24, 24, 20, 18, 16, 14, 13, 12, 11, 10, 9, 8,
        ]),
        "unf" => inch(&[
            80, 72, 64, 56, 48, 44, 40, 36, 32, 28, 28, 24, 24, 20, 20, 18, 18, 16, 14, 12,
        ]),
        _ => false,
    };
    check(
        ok,
        "O diâmetro e o passo precisam corresponder à rosca selecionada.",
    )
}

fn teeth(p: &Value, pitch: f64) -> Result<(f64, f64)> {
    let positive = |key| valid(n(p, key), 0.001, 2000.);
    let diameter = n(p, "diameter");
    let neck = n(p, "neckDiameter");
    let flute = n(p, "flute");
    check(
        positive("neckDiameter") && neck < diameter,
        "O diâmetro do pescoço deve ser positivo e menor que o da cabeça.",
    )?;
    check(
        positive("neckLength"),
        "Informe um comprimento positivo para o pescoço.",
    )?;
    check(
        positive("shankDiameter") && positive("reach"),
        "Informe o diâmetro da haste e o comprimento livre reais da fresa.",
    )?;
    check(
        flute + n(p, "neckLength") <= n(p, "reach") + 1e-9,
        "O comprimento livre deve cobrir o corte útil e o pescoço.",
    )?;
    let angle = n(p, "threadAngle");
    check(
        angle > 0. && angle < 180.,
        "O ângulo do perfil de rosca deve ficar entre 0° e 180°.",
    )?;
    let teeth = n(p, "threadTeeth");
    check(count(teeth, 1., 64.), "Informe de 1 a 64 dentes axiais.")?;
    let min = n(p, "threadPitchMin");
    let max = n(p, "threadPitchMax");
    check(
        positive("threadPitchMin") && positive("threadPitchMax") && max >= min,
        "Confira a faixa de passos da fresa de rosca.",
    )?;
    check(
        teeth == 1. || min == max,
        "Para vários dentes axiais, use o mesmo passo mínimo e máximo.",
    )?;
    check(
        valid(pitch, min - 1e-9, max + 1e-9),
        "O passo da rosca é incompatível com a fresa.",
    )?;
    let spacing = if teeth == 1. { 0. } else { min };
    let height = (diameter - neck) * tool_math::slope(angle);
    let span = (teeth - 1.) * spacing;
    let first = (flute - span) / 2.;
    check(
        height >= 0.001
            && height + span <= flute + 1e-9
            && (teeth == 1. || height <= spacing + 1e-9),
        "Os dentes não cabem na altura ou no passo da fresa de rosca.",
    )?;
    Ok((first, first + span))
}

pub(super) struct Thread {
    pub lead: f64,
    pub outer: f64,
    pub blank: f64,
    internal: bool,
    penetration: f64,
    pilot: f64,
    runout: f64,
    free: f64,
    usable: f64,
    first: f64,
    last: f64,
}

pub(super) fn dimensions(p: &Value, depth: f64) -> Result<Thread> {
    let internal = p["threadSide"] == "internal";
    let starts = n(p, "threadStarts");
    let diameter = n(p, "threadDiameter");
    let pitch = n(p, "threadPitch");
    check(
        (internal || p["threadSide"] == "external")
            && matches!(p["threadHand"].as_str(), Some("left" | "right"))
            && count(starts, 1., 4.)
            && count(n(p, "threadPasses"), 1., 20.)
            && valid(diameter, 0.01, 1e5)
            && valid(pitch, 0.01, 2000.),
        "Confira o diâmetro, o passo, o sentido, as entradas e as passadas da rosca.",
    )?;
    let (first, last) = teeth(p, pitch)?;
    check(
        n(p, "threadTeeth") == 1. || starts == 1.,
        "Para uma rosca com várias entradas, use uma fresa de perfil único.",
    )?;
    let angle = n(p, "threadAngle");
    let standard = (angle - 60.).abs() <= 1e-8;
    check(
        standard || p["threadStandard"] == "custom",
        "Use uma fresa de rosca de 60° para este padrão.",
    )?;
    check(
        depth + GUARD <= n(p, "flute") + n(p, "neckLength") && depth + GUARD <= n(p, "reach"),
        "O pescoço ou o comprimento livre não alcança o fundo da rosca.",
    )?;
    let cutter = n(p, "diameter") / 2.;
    check(
        valid(
            n(p, "holeClearance"),
            if internal {
                GUARD
            } else {
                n(p, "diameter") + 0.25
            },
            1e5,
        ),
        "Confirme a folga no fundo do pré-furo ou ao redor do ressalto.",
    )?;
    let pilot = n(p, "pilotDiameter") / 2.;
    check(
        internal || (diameter - n(p, "pilotDiameter")).abs() <= 0.001,
        "O diâmetro do ressalto preparado deve coincidir com o nominal da rosca.",
    )?;
    let minor = optional(p, "threadMinorDiameter", 0.);
    check(
        internal || valid(minor, 0., 1e5) && minor < diameter && (minor != 0. || standard),
        "Informe um diâmetro menor válido para a rosca externa.",
    )?;
    let root = (if internal {
        diameter
    } else if minor != 0. {
        minor
    } else {
        diameter - 1.226869 * pitch
    }) / 2.
        + n(p, "radialCorrection");
    let penetration = if internal { root - pilot } else { pilot - root };
    check(
        root >= GUARD
            && penetration >= GUARD
            && penetration < cutter - n(p, "neckDiameter") / 2. - GUARD
            && 2. * penetration * tool_math::slope(angle) < pitch - 0.002,
        "Confira o pré-furo, a profundidade do perfil e a folga do pescoço na rosca.",
    )?;
    check(
        !internal || pilot - cutter >= 2. * GUARD,
        "O pré-furo não permite introduzir e retirar a fresa de rosca.",
    )?;
    let lead = pitch * starts;
    let runout = (lead * 250. - 1e-8).ceil() / 1000.;
    let usable = depth - first - runout;
    check(
        usable >= lead - 1e-8,
        "A altura não comporta uma volta completa, a ponta e a saída da rosca.",
    )?;
    let free = if internal {
        pilot - cutter - ((pilot - cutter) / 2.).min(0.15)
    } else {
        pilot + cutter + 0.15
    };
    let outer = if internal { root } else { free + cutter };
    let blank = if internal { root } else { pilot };
    Ok(Thread {
        internal,
        lead,
        runout,
        usable,
        free,
        outer,
        blank,
        first,
        last,
        pilot,
        penetration,
    })
}

impl Thread {
    pub fn describe(&self, info: &mut Value) {
        info["lead"] = json!(self.lead);
        info["runout"] = json!(self.runout);
        info["firstTooth"] = json!(self.first);
        info["usableDepth"] = json!(self.usable);
    }

    fn blend(
        &self,
        ctx: &Context,
        p: &Value,
        row: &mut Row,
        xy: XY,
        from: [f64; 3],
        to: [f64; 3],
    ) -> Result<()> {
        let [r0, z0, a0] = from;
        let [r1, z1, a1] = to;
        let delta = (r0 - r1).abs();
        let sweep = (a1 - a0).abs();
        let curvature = 6. * delta + 3. * delta * sweep + r0.max(r1) * sweep * sweep;
        let steps = (curvature / (8. * (0.003f64.min(n(p, "meshTolerance")) - 0.00087)))
            .sqrt()
            .ceil()
            .max(4.);
        let speed = feed(p, r0.min(r1), self.lead, !self.internal)?;
        for i in usize::from(!row.points.is_empty())..=steps as usize {
            if i % 1024 == 0 {
                ctx.poll()?;
            }
            let u = i as f64 / steps;
            let radius = r0 + (r1 - r0) * u * u * (3. - 2. * u);
            let (s, c) = trig(a0 + (a1 - a0) * u);
            row.line(
                [xy[0] + radius * c, xy[1] + radius * s, z0 + (z1 - z0) * u],
                speed,
            )?;
        }
        Ok(())
    }

    pub fn rows(
        &self,
        ctx: &Context,
        p: &Value,
        xy: XY,
        top: f64,
        bottom: f64,
        out: &mut Paths,
    ) -> Result<()> {
        let clockwise = p["millDirection"]
            == if self.internal {
                "conventional"
            } else {
                "climb"
            };
        let right = p["threadHand"] == "right";
        let low = bottom + self.runout;
        let high = (low + self.lead).max(top - (self.last * 1000. + 1e-8).floor() / 1000.);
        let high_exit = high + self.runout.min(top - high);
        let (entry, start, end, exit) = if right != clockwise {
            (bottom, low, high, high_exit)
        } else {
            (high_exit, high, low, bottom)
        };
        let sign = if right { 1. } else { -1. };
        let passes = n(p, "threadPasses");
        let starts = n(p, "threadStarts");
        let cutter = n(p, "diameter") / 2.;
        for pass in 1..=(passes + n(p, "finishPasses")) as usize {
            let removal = self.penetration * (pass as f64).min(passes) / passes;
            let r = if self.internal {
                self.pilot + removal - cutter
            } else {
                self.pilot - removal + cutter
            };
            for index in 0..starts as usize {
                let angle =
                    |z: f64| index as f64 * TAU / starts + sign * (z - low) * TAU / self.lead;
                let mut row = Row::default();
                self.blend(
                    ctx,
                    p,
                    &mut row,
                    xy,
                    [self.free, entry, angle(entry)],
                    [r, start, angle(start)],
                )?;
                row.arc(
                    ctx,
                    p,
                    xy,
                    r,
                    angle(start),
                    TAU * (high - low) / self.lead,
                    clockwise,
                    start,
                    end,
                    feed(p, r, self.lead, !self.internal)?,
                )?;
                self.blend(
                    ctx,
                    p,
                    &mut row,
                    xy,
                    [r, end, angle(end)],
                    [self.free, exit, angle(exit)],
                )?;
                out.finish(row)?;
            }
        }
        Ok(())
    }
}
