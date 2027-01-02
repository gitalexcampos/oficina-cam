//! engine.js around the planner of the 2D contours: the grid of the stock, the
//! selection, the pass over the ends, the local heights and the last checks.
use super::boundary::Selection;
use super::layers;
use super::*;
use crate::machining::cutter::{self, Cutter};
use crate::machining::surface::raster::model_cells;
use crate::machining::{area, leads, planar};

/// Top of the model over each cell of the stock grid.
#[derive(Default)]
pub(super) struct Grid {
    pub nx: usize,
    pub cells: Vec<f64>,
}

/// One operation, the same for all its passes.
pub(super) struct Job<'a> {
    pub input: &'a Value,
    pub model: &'a Value,
    pub p: &'a Value,
    pub origin: Origin,
    pub limits: Value,
    pub size: Pose,
    pub mesh: Vec<[f64; 9]>,
    pub grid: Grid,
    /// The profile of a mill other than the plain flat one.
    pub cutter: Option<Cutter>,
    pub cancelled: &'a dyn Fn() -> bool,
}

fn given(v: &Value) -> bool {
    !v.is_null() && v != ""
}

impl Job<'_> {
    pub(super) fn margins(&self) -> Point {
        let margin = field(self.p, "margin", 0.);
        ["marginX", "marginY"].map(|key| field(self.p, key, margin))
    }

    /// planarCutRadius at one height of this tool.
    pub(super) fn radius(&self, z: f64) -> f64 {
        cutter::planar_radius(self.p, self.cutter.as_ref(), Some(z))
    }

    /// The dimensions that createPlanarWallClearance needs.
    pub(super) fn check_body(&self) -> Plan<()> {
        let p = self.p;
        for (key, label) in [
            ("shankDiameter", "Diâmetro da haste"),
            ("holderDiameter", "Diâmetro do porta-ferramenta"),
            ("holderLength", "Comprimento do porta-ferramenta"),
        ] {
            if given(&p[key]) && !p[key].as_f64().is_some_and(|v| v > 0. && v <= 2000.) {
                return Err(format!(
                    "{label}: informe um número maior que zero e até 2000 mm, ou deixe em branco."
                ));
            }
        }
        if given(&p["holderDiameter"]) != given(&p["holderLength"]) {
            return Err("Para conferir o porta-ferramenta no Desbaste 2D, informe seu diâmetro e comprimento, ou deixe ambos em branco.".into());
        }
        Ok(())
    }

    /// The body of the tool may reach the stock below the cutting length. The
    /// protection of the walls is not here yet, so such a pass is refused.
    pub(super) fn check_walls(&self, z: f64) -> Plan<()> {
        let p = self.p;
        let (top, flute) = (n(p, "top"), n(p, "flute"));
        let reach = if given(&p["reach"]) {
            n(p, "reach")
        } else {
            flute
        };
        let meets = |start: f64| top > z + start + 1e-8;
        if meets(flute) || given(&p["holderDiameter"]) && meets(reach) {
            return Err(OUTSIDE.into());
        }
        Ok(())
    }

    /// summary() of a wall clearance that never met the stock.
    pub(super) fn clearance(&self) -> Value {
        let p = self.p;
        let shank = p["shankDiameter"].as_f64();
        json!({"active":false,"adjusted":false,"source":"initial-stock","sourceOperations":0,
            "sourceOperationIds":[],"sourceNames":[],"resolution":null,"fluteLength":p["flute"],
            "shankDiameter":shank.unwrap_or(n(p, "diameter")),"assumedShankDiameter":shank.is_none(),
            "holderIncluded":given(&p["holderDiameter"]),"blockedCells":0,"protectedAreaMm2":0,
            "areaEstimate":true,"levels":[],"clearanceMm":0.003})
    }

    /// open-ends.js and face-side-entry.js may leave through a side without
    /// wall when a floor below the top ends on a face of the blank. Both are
    /// still missing, so a selection that could use them is refused.
    pub(super) fn check_edges(&self, planning: &Value, z: f64, selection: &Selection) -> Plan<()> {
        const EPS: f64 = 1e-7;
        let p = self.p;
        if p["tool"] != "flat" || !self.model["dxf"].is_null() {
            return Ok(());
        }
        let floor = match area::mode(planning) {
            "cavity" if !planning["cadPocket"].is_null() => {
                match planning["areaCavities"].as_array().map(Vec::as_slice) {
                    Some([only]) => n(only, "planeZ"),
                    _ => return Ok(()),
                }
            }
            "faces" => {
                let faces = planning["areaFaces"].as_array().ok_or(OUTSIDE)?;
                let faces = faces.iter().filter_map(Value::as_u64);
                let mut zs = faces.flat_map(|i| {
                    let triangle = self.mesh.get(i as usize);
                    [2, 5, 8].map(|k| triangle.map_or(f64::NAN, |t| t[k]))
                });
                let floor = zs.next().ok_or(OUTSIDE)?;
                if zs.any(|z| (z - floor).abs() > EPS) {
                    return Ok(());
                }
                floor
            }
            _ => return Ok(()),
        };
        if !(floor < 0. && z >= floor + n(p, "allowance") - 1e-9) {
            return Ok(());
        }
        let ([low, high], margins) = (selection.bounds(), self.margins());
        let ends = |i: usize| low[i].abs() <= EPS || (high[i] - self.size[i]).abs() <= EPS;
        // An open slot of a CAD floor keeps its other two walls inside.
        let walled = |i: usize| low[i] > EPS && high[i] < self.size[i] - EPS;
        let faces = area::mode(planning) == "faces";
        if (0..2).any(|i| margins[i] == 0. && ends(i) && (faces || walled(1 - i))) {
            return Err(OUTSIDE.into());
        }
        Ok(())
    }

    /// heightGrid. A drawing has no faces, and all its cells stay at the base.
    fn stock_grid(&self, h: f64) -> Plan<Grid> {
        if !self.mesh.is_empty() {
            let (nx, _, cells) = model_cells(self.model, h, self.cancelled)?;
            return Ok(Grid { nx, cells });
        }
        let [nx, ny] = [0, 1].map(|i| (self.size[i] / h).ceil() as usize);
        if nx.saturating_mul(ny) > 180_000 {
            return Err("Malha muito grande. Aumente a resolução (mm).".into());
        }
        let cells = vec![-self.size[2]; nx * ny];
        Ok(Grid { nx, cells })
    }

    /// boundedResolution, with the limit of this planner.
    fn resolution(&self) -> f64 {
        const CELLS: f64 = 155_000.;
        let margins = self.margins();
        let [w, d] = [0, 1].map(|i| self.size[i] + 2. * margins[i]);
        let requested = n(self.p, "resolution");
        let mut h = requested.max(0.02).max((w * d / CELLS).sqrt());
        while ((w / h).ceil() + 4.) * ((d / h).ceil() + 4.) > CELLS {
            h *= 1.025;
        }
        h
    }
}

/// cadPocketParameters.
pub(super) fn cad_floors(model: &Value, p: &Value) -> Plan<Value> {
    let single = json!([p["cadPocket"]]);
    let floors = p.get("cadPockets").unwrap_or(&single);
    let list = floors.as_array().map_or(&[][..], Vec::as_slice);
    let valid = |floor: &Value| {
        floor["planeZ"].as_f64().is_some_and(|z| z < 0.)
            && floor["loops"].as_array().is_some_and(|l| !l.is_empty())
            && given(&floor["matchKey"])
    };
    let repeated = |i: usize| {
        list[..i]
            .iter()
            .any(|f| f["matchKey"] == list[i]["matchKey"])
    };
    if !model["dxf"].is_null()
        || list.is_empty()
        || list.len() > 1000
        || !list.iter().all(valid)
        || (0..list.len()).any(repeated)
        || !p["cadPocket"].is_null() && list[0]["matchKey"] != p["cadPocket"]["matchKey"]
    {
        return Err("Selecione um fundo plano do STEP antes de calcular.".into());
    }
    // The original reads the floor of a single pocket from `cadPocket` alone.
    if list.len() == 1 && p["cadPocket"].is_null() {
        return Err(OUTSIDE.into());
    }
    let mut planning = p.clone();
    planning["areaMode"] = json!("cavity");
    planning["areaCavities"] = floors.clone();
    Ok(planning)
}

/// The top of the model over the stock, when the operation counts on air above
/// its upper limit.
fn envelope(job: &Job, h: f64) -> Value {
    let ny = job.grid.cells.len() / job.grid.nx;
    json!({"cells":job.grid.cells,"nx":job.grid.nx,"ny":ny,"h":h,"z":job.size[2]})
}

pub(super) fn calculate(
    input: &Value,
    origin: Origin,
    limits: Value,
    cancelled: &dyn Fn() -> bool,
) -> Plan<Value> {
    let (model, p) = (&input["model"], &input["p"]);
    let mut job = Job {
        input,
        model,
        p,
        origin,
        limits,
        size: serde_json::from_value(model["size"].clone()).map_err(|_| OUTSIDE)?,
        mesh: area::mesh(model)?,
        grid: Grid::default(),
        cutter: Cutter::new(p)?,
        cancelled,
    };
    let cad = p["areaMode"] == "cad-pocket";
    let h = job.resolution();
    let scene = layers::scene(&job, h, &|| {
        if cad {
            cad_floors(model, p)
        } else if model["dxf"].is_null() {
            Ok(p.clone())
        } else {
            planar::pocket(input)
        }
    })?;
    job.grid = job.stock_grid(h)?;
    let job = job;
    let mut ends = layers::ends(&job, &scene)?;
    let plan = layers::plan(&job, &scene, ends.as_mut())?;
    let turned = &model["orientation"];
    let turned = if turned.is_null() {
        json!([0, 0, 0])
    } else {
        turned.clone()
    };
    let rows = plan.paths.len();
    let arcs: Vec<Vec<Value>> = plan
        .arcs
        .iter()
        .map(|row| row.iter().map(|arc| arc.json(0)).collect())
        .collect();
    let mut result = json!({"paths":plan.paths,"pathArcs":arcs,"pathDirectLinks":plan.links,
        "contours":plan.contours,"area":scene.area,"p":p,"limits":job.limits,
        "origin":super::super::origin_json(&job.origin),"modelSize":job.size,
        "orientation":turned});
    if let Some(mesh) = plan.mesh {
        result["mesh"] = mesh;
    }
    if job.limits["assumesClearedAbove"] == true {
        result["stockEnvelope"] = envelope(&job, h);
    }
    if cad {
        let floors = scene.planning["areaCavities"].as_array().ok_or(OUTSIDE)?;
        if floors.len() > 1 {
            result["contours"]["cadPocketFloorZs"] =
                floors.iter().map(|floor| floor["planeZ"].clone()).collect();
        } else {
            result["contours"]["cadPocketFloorZ"] = p["cadPocket"]["planeZ"].clone();
        }
    }
    if let Some(ends) = &mut ends {
        ends.finish(&mut result, rows)?;
    }
    // engine.js keeps the safe height for the mills of isSpecialMill.
    if job.cutter.is_none() {
        result = transfer::finish(&job, result, &plan.arcs)?;
    }
    planar::check_reach(p, &result, cancelled)?;
    leads::certify(p, &mut result)?;
    if job.cutter.is_some() {
        planar::check_flute(p, &result)?;
    }
    Ok(result)
}
