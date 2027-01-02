//! Differential probe of the ends of a pocket. The layers come ready from the
//! test, so that several openings, islands and a split can be compared before
//! the general 2D contours exist in the port. It is never a calculation.
use super::pocket::{Boundary, Layer, PocketLeads, Window};
use super::*;
use crate::machining::{cavity, pockets, setup};

pub(in crate::machining) fn run(input: &Value, cancelled: &dyn Fn() -> bool) -> Plan<Value> {
    let p = &input["p"];
    let (origin, _) = setup(input)?;
    let selections = cavity::selected(&input["planning"])?;
    let open = || {
        Ok::<_, String>(cavity::geometry(&input["model"], &selections, true, cancelled)?.regions)
    };
    let mut boundary = open()?;
    let mut union = if selections.len() > 1 {
        Some(open()?)
    } else {
        None
    };
    let leads = Leads::of(p)?.ok_or(INVALID)?;
    let union = union.as_mut().map(|union| union as &mut dyn Boundary);
    let mut plan = PocketLeads::new(p, leads, union)?;
    let round = |q: Pose| pockets::snapped(&origin, q);
    let mut rows: Vec<Vec<Pose>> = Vec::new();
    for data in input["layers"].as_array().ok_or(INVALID)? {
        let n = |key: &str| data[key].as_f64().ok_or(INVALID);
        let i = |key: &str| data[key].as_i64().ok_or(INVALID);
        let text = data["mask"].as_str().ok_or(INVALID)?;
        let mask: Vec<_> = text.bytes().map(|cell| cell == b'1').collect();
        let (nx, ny) = (i("nx")?, i("ny")?);
        let sizes = 1..=1_000_000;
        if !sizes.contains(&nx) || !sizes.contains(&ny) {
            return Err(INVALID.into());
        }
        let (nx, ny) = (nx as usize, ny as usize);
        // The planner always leaves one empty cell around the window.
        let border = |k: usize| {
            let (x, y) = (k % (nx + 2), k / (nx + 2));
            x == 0 || x == nx + 1 || y == 0 || y == ny + 1
        };
        let open = |(k, &cell): (usize, &bool)| cell && border(k);
        if mask.len() != (nx + 2) * (ny + 2) || mask.iter().enumerate().any(open) {
            return Err(INVALID.into());
        }
        let layer = Layer {
            window: Window {
                h: n("h")?,
                x0: n("x0")?,
                y0: n("y0")?,
                nx,
                ny,
                grid: [i("gridX")?, i("gridY")?],
            },
            mask: &mask,
            z: n("z")?,
            pocket: i("pocketId")? as usize,
            cut_radius: n("cutRadius")?,
            round: &round,
        };
        let paths = serde_json::from_value(data["paths"].clone());
        let mut paths: Vec<Vec<Pose>> = paths.map_err(|_| INVALID)?;
        if paths.iter().any(Vec::is_empty) {
            return Err(INVALID.into());
        }
        plan.prepare(&mut paths, &layer, &mut boundary)?;
        plan.layer(&mut paths, rows.len(), &layer, &mut boundary)?;
        rows.extend(paths);
    }
    let mut result = json!({"paths":rows});
    plan.finish(&mut result, rows.len())?;
    Ok(result)
}
