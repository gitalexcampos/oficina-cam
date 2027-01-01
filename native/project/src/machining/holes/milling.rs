//! src/cam/2d/hole-milling.js. Validate every target before the first row.
use super::*;
use helix::{feed, Paths, Row};

const DIAMETER: &str = "Confira o diâmetro final, o pré-furo e a folga da fresa no furo.";

struct Bore {
    core: f64,
    wall: f64,
    rings: f64,
}

fn passes(width: f64, step: f64) -> f64 {
    (width / step - 1e-10).ceil().max(1.)
}

fn bore(p: &Value, h: &Value) -> Result<(Bore, f64)> {
    let cutter = n(p, "diameter") / 2.;
    let diameter = if n(p, "boreDiameter") == 0. {
        2. * n(h, "radius")
    } else {
        n(p, "boreDiameter")
    };
    let outer = diameter / 2. + n(p, "radialCorrection") - n(p, "allowance");
    let wall = outer - cutter;
    let pilot = n(p, "pilotDiameter") / 2.;
    check(
        valid(diameter, 0.001, 1e5) && wall >= GUARD && outer > pilot + GUARD,
        DIAMETER,
    )?;
    let (core, rings) = if pilot != 0. {
        let core = pilot - cutter;
        (core, passes(wall - core, n(p, "step")))
    } else {
        let core = wall.min(0.8 * cutter);
        (
            core,
            1. + ((wall - core) / n(p, "step") - 1e-10).ceil().max(0.),
        )
    };
    Ok((Bore { core, wall, rings }, outer))
}

fn validate_bore(p: &Value, depth: f64) -> Result<()> {
    let diameter = n(p, "diameter");
    let flute = n(p, "flute");
    let pilot = n(p, "pilotDiameter");
    let size = ["boreDiameter", "allowance", "axialAllowance"]
        .iter()
        .all(|k| valid(n(p, k), 0., 1e5));
    check(
        size && valid(n(p, "step"), 0.001, diameter - GUARD)
            && valid(n(p, "depth"), 0.001, flute)
            && matches!(p["boreMode"].as_str(), Some("helical" | "circular")),
        "Confira o diâmetro do furo, os passos e os sobremetais.",
    )?;
    let reserve = |key| if n(p, key) > diameter { GUARD } else { 0. };
    check(
        (flute - reserve("shankDiameter"))
            .min(optional(p, "reach", flute) - reserve("holderDiameter"))
            >= depth - 1e-8,
        REACH,
    )?;
    check(
        pilot <= 0. || pilot >= diameter + 2. * GUARD,
        "O pré-furo precisa ser maior que a fresa para a entrada livre.",
    )
}

pub(super) fn cutting_parameters(p: &Value) -> bool {
    valid(n(p, "flute"), 0.001, 2000.)
        && valid(n(p, "feed"), 0.001, 1e6)
        && valid(n(p, "plunge"), 0.001, 1e6)
        && valid(n(p, "rpm"), 1., 1e6)
        && valid(n(p, "meshTolerance"), 0.001, 10.)
        && matches!(p["millDirection"].as_str(), Some("climb" | "conventional"))
}

pub(super) fn generate(ctx: &Context, p: &Value, limit_bottom: f64) -> Result<Value> {
    let thread = p["operation"] == "thread";
    check(
        p["tool"] == if thread { "threadMill" } else { "flat" },
        "Use uma fresa de topo reto para furos ou uma fresa de rosca para roscar em três eixos.",
    )?;
    let pilot = n(p, "pilotDiameter");
    let finish = n(p, "finishPasses");
    check(
        cutting_parameters(p)
            && valid(n(p, "diameter"), 0.05, 2000.)
            && valid(optional(p, "reach", n(p, "flute")), 0.001, 2000.)
            && valid(n(p, "radialCorrection"), -1000., 1000.)
            && valid(pilot, 0., 1e5)
            && count(finish, 0., 5.),
        TOOL,
    )?;
    check(
        !thread && pilot == 0. || p["blankConfirmed"] == true && pilot != 0.,
        "Confirme o pré-furo ou o ressalto já preparado antes de calcular.",
    )?;
    let stock = n(p, "top");
    let top = ctx.up(stock);
    let bottom = ctx.up(limit_bottom + if thread { 0. } else { n(p, "axialAllowance") });
    let depth = top - bottom;
    let limit_top = n(&ctx.limits, "top");
    check(
        ctx.limits["assumesClearedAbove"] != true
            && valid(stock, 0., 1e5)
            && valid(limit_top - stock, -1e-8, 1e5)
            && valid(depth, 0.001 - 1e-9, 1e5)
            && bottom < stock - 1e-8
            && valid(n(p, "safe") - ctx.up(limit_top), 0.001 - 1e-9, 1e5),
        "Use o topo do bloco, um fundo abaixo dele e Z seguro acima da abertura.",
    )?;
    let geometry = if thread {
        Some(thread::dimensions(p, depth)?)
    } else {
        validate_bore(p, depth)?;
        None
    };
    let mut turns = 0.;
    let mut targets: Vec<(XY, f64, f64, Option<Bore>)> = Vec::new();
    for h in holes(p)? {
        let xy = ctx.mill_center(h)?;
        let (outer, blank, tool, additional) = if let Some(g) = &geometry {
            let turns = n(p, "threadStarts")
                * (n(p, "threadPasses") + finish)
                * (1. + (depth / g.lead).ceil());
            (g.outer, g.blank, None, turns)
        } else {
            let (b, outer) = bore(p, h)?;
            let turns = (b.rings + finish) * (passes(depth, n(p, "depth")) + 2.);
            (outer, outer, Some(b), turns)
        };
        ctx.inside(xy, blank)?;
        for &(prev, prev_outer, prev_blank, _) in &targets {
            check(
                distance(xy, prev) >= (outer + prev_blank).max(blank + prev_outer) + GUARD,
                OVERLAP,
            )?;
        }
        targets.push((xy, outer, blank, tool));
        turns += additional;
        check(turns <= 100000., BUDGET)?;
    }
    let mut out = Paths::default();
    for (xy, _, _, tool) in &targets {
        if let Some(g) = &geometry {
            g.rows(ctx, p, *xy, top, bottom, &mut out)?;
        } else if let Some(b) = tool {
            b.rows(ctx, p, *xy, top, bottom, &mut out)?;
        }
    }
    let mut result = out.result(targets.len());
    if let Some(g) = geometry {
        g.describe(&mut result["holeMilling"]);
    }
    Ok(result)
}

impl Bore {
    fn rows(
        &self,
        ctx: &Context,
        p: &Value,
        xy: XY,
        top: f64,
        bottom: f64,
        out: &mut Paths,
    ) -> Result<()> {
        let depth = top - bottom;
        let layers = passes(depth, n(p, "depth"));
        let clockwise = p["millDirection"] == "conventional";
        let pilot = n(p, "pilotDiameter") != 0.;
        let helical = p["boreMode"] == "helical";
        let mut row = Row::default();
        let count = if helical { 1 } else { layers as usize };
        for layer in 1..=count {
            let z = if helical {
                bottom
            } else {
                top - depth * layer as f64 / layers
            };
            let previous = if helical {
                top
            } else {
                top - depth * (layer - 1) as f64 / layers
            };
            for ring in 0..self.rings as usize {
                let r = if pilot {
                    self.core + (self.wall - self.core) * (ring + 1) as f64 / self.rings
                } else if self.rings == 1. {
                    self.wall
                } else {
                    self.core + (self.wall - self.core) * ring as f64 / (self.rings - 1.)
                };
                let tangent = [xy[0] + r / 2., xy[1]];
                let ramp = helical || ring == 0 && !pilot;
                let entry = if ramp { previous } else { z };
                if !ramp && ring == 0 {
                    row.line([xy[0], xy[1], z], n(p, "plunge"))?;
                }
                let transition = feed(p, r / 2., 0., false)?;
                row.arc(
                    ctx,
                    p,
                    tangent,
                    r / 2.,
                    PI,
                    PI,
                    clockwise,
                    entry,
                    entry,
                    transition,
                )?;
                if ramp {
                    let turns = if helical { layers } else { 1. };
                    let speed = feed(p, r, (previous - z) / turns, false)?;
                    row.arc(
                        ctx,
                        p,
                        xy,
                        r,
                        0.,
                        TAU * turns,
                        clockwise,
                        previous,
                        z,
                        speed,
                    )?;
                }
                let rim = 1.
                    + if ring + 1 == self.rings as usize {
                        n(p, "finishPasses")
                    } else {
                        0.
                    };
                row.arc(
                    ctx,
                    p,
                    xy,
                    r,
                    0.,
                    TAU * rim,
                    clockwise,
                    z,
                    z,
                    feed(p, r, 0., false)?,
                )?;
                row.arc(ctx, p, tangent, r / 2., 0., PI, clockwise, z, z, transition)?;
                if helical {
                    out.finish(std::mem::take(&mut row))?;
                }
            }
        }
        if !helical {
            out.finish(row)?;
        }
        Ok(())
    }
}
