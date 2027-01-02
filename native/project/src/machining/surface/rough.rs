//! P31. Reopened roughing, which asks for the tolerance-driven surface.
//! `plan` proposes rows, `witness` proposes reasons and neither decides.
//! Only `proof`, over integers and the nominal request, can admit them.
//! Requests outside `request` keep the refusal of raster.rs.
use super::*;
use oficina_parity::cam::local_links::{self, Blank, Cutter, Row};
use request::{Kind, Request};
use std::cell::Cell;

#[path = "rough_plan.rs"]
mod plan;
#[path = "rough_proof.rs"]
mod proof;
#[path = "rough_request.rs"]
mod request;
#[cfg(all(test, not(target_arch = "wasm32")))]
#[path = "rough_tests.rs"]
mod tests;
#[path = "rough_witness.rs"]
mod witness;

const MAX_POINTS: usize = 350_000;
/// Contacts, subdivisions, witnesses and exact comparisons of one request. The
/// web repeats the whole calculation while the operator waits.
const WORK: u64 = 5_000_000;

/// One budget for the whole request. Running out never returns a path.
struct Work<'a> {
    left: Cell<u64>,
    stopped: Cell<bool>,
    cancelled: &'a dyn Fn() -> bool,
}

impl<'a> Work<'a> {
    fn new(left: u64, cancelled: &'a dyn Fn() -> bool) -> Self {
        Self {
            left: Cell::new(left),
            stopped: Cell::new(false),
            cancelled,
        }
    }

    /// A brief signal is kept until the request ends.
    fn check(&self) -> Checked<()> {
        if (self.cancelled)() {
            self.stopped.set(true);
        }
        if self.stopped.get() {
            return Err("cancelled".into());
        }
        Ok(())
    }

    fn tick(&self) -> Checked<()> {
        let left = self.left.get();
        if left % 1024 == 0 || self.stopped.get() {
            self.check()?;
        }
        if left == 0 {
            return Err(OUTSIDE.into());
        }
        self.left.set(left - 1);
        Ok(())
    }
}

/// Entry and retract height of each row, from the grid of local-links.js.
fn heights(q: &Request, p: &Value, rows: &Paths, work: &Work) -> Checked<Vec<[f64; 2]>> {
    let [radius, tip, tangent, join, slope] = raster::profile(p);
    let cutter = Cutter {
        kind: q.kind as u32,
        radius,
        tip,
        tangent,
        join,
        slope,
        flute: q.flute,
        reach: q.reach,
    };
    let blank = Blank {
        low: q.margin.map(|m| -m),
        size: std::array::from_fn(|i| q.size[i] + 2. * q.margin[i]),
        top: q.top,
        safe: q.safe,
        zero: q.origin[2],
    };
    let list: Vec<Row> = rows
        .iter()
        .map(|r| Row {
            points: r.iter().map(|&v| q.rounded(v)).collect(),
            ends: [r[0][2], r[r.len() - 1][2]],
        })
        .collect();
    // The grid has a budget of its own and no call goes out of it.
    work.check()?;
    let found = local_links::heights(&cutter, &blank, &list);
    work.check()?;
    found.ok_or_else(|| OUTSIDE.into())
}

/// The whole proof of one motion. Its reasons are always found again here.
fn certify(q: &Request, p: &Value, rows: &Paths, links: &[[f64; 2]], work: &Work) -> Checked<()> {
    let formed = !rows.is_empty() && rows.iter().all(|r| r.len() > 1);
    if !formed || links.len() != rows.len() {
        return Err(OUTSIDE.into());
    }
    let evidence = witness::collect(q, raster::profile(p), rows, links, work)?;
    let proven = proof::certify(q, rows, links, &evidence, work);
    work.check()?;
    proven.map_err(|_| OUTSIDE.into())
}

pub(super) fn calculate(
    input: &Value,
    origin: &Origin,
    limits: &Value,
    data: &mut Value,
    cancelled: &dyn Fn() -> bool,
) -> Checked<Paths> {
    let (model, p) = (&input["model"], &input["p"]);
    // The row budget of the reference speaks first. Past it, only a complete
    // certificate replaces the refusal.
    let why = raster::rough_refusal(model, p, origin, limits, cancelled);
    if why != OUTSIDE {
        return Err(why.into());
    }
    let q = Request::read(input, origin, limits).ok_or(OUTSIDE)?;
    let work = Work::new(WORK, cancelled);
    let (rows, removed) = plan::rows(&q, raster::profile(p), &work)?;
    let links = heights(&q, p, &rows, &work)?;
    certify(&q, p, &rows, &links, &work)?;
    data["motionOptimization"] = json!({"linearPointsRemoved": removed});
    data["pathEntryHeights"] = links.iter().map(|v| v[0]).collect();
    data["pathRetractHeights"] = links.iter().map(|v| v[1]).collect();
    Ok(rows)
}
