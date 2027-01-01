//! app.js pickDrillAt and profileNearestPoint for STEP drawings.
//! Project the actual sampled edges, including the closing segment. Keep
//! non-circular profiles in the hit test, even if their outline isn't drawn.
use super::*;
use oficina_parity::render::guides::Frame;

const TOP: &str = "Use a vista superior para selecionar círculos.";
const INVALID: &str = "Escolha um perfil circular fechado para obter o centro.";

pub struct StepRims {
    snapshot: Option<Snapshot>,
    profiles: Vec<Value>,
}

impl StepRims {
    /// Assembly wires already include the instance transform and qualified ID.
    /// The placement host discards this set when the scene or targets change.
    pub fn for_assembly(layout: &Value, ids: &[Value]) -> Result<Self, String> {
        Ok(Self {
            snapshot: None,
            profiles: assembly::assembly_step_profiles(layout, ids, false, &|| false)?,
        })
    }

    /// app.js draws the circular outlines only. Hit testing still uses all wires.
    pub fn circles(&self) -> Result<Vec<Vec<[f64; 3]>>, String> {
        let mut circles = Vec::new();
        for profile in self.profiles.iter().filter(|p| p["circle"].is_object()) {
            let z = profile["z"].as_f64().ok_or(INVALID)?;
            let mut line = Vec::new();
            for p in profile["points"].as_array().ok_or(INVALID)? {
                line.push([
                    p[0].as_f64().ok_or(INVALID)?,
                    p[1].as_f64().ok_or(INVALID)?,
                    z,
                ]);
            }
            circles.push(line);
        }
        Ok(circles)
    }

    pub fn current(&self, editor: &Editor) -> bool {
        self.snapshot.as_ref().is_some_and(|s| s.current(editor))
    }
}

fn segment_distance([u, v]: [f64; 2], [x, y, _]: [f64; 3], b: [f64; 3]) -> f64 {
    let (dx, dy) = (b[0] - x, b[1] - y);
    let length = dx * dx + dy * dy;
    let t = if length == 0. {
        0.
    } else {
        (((u - x) * dx + (v - y) * dy) / length).clamp(0., 1.)
    };
    indexed_hypot(u - (x + t * dx), v - (y + t * dy))
}

fn distance(seed: [f64; 2], frame: &Frame, profile: &Value) -> Result<f64, String> {
    let z = profile["z"].as_f64().ok_or(INVALID)?;
    let points = profile["points"].as_array().ok_or(INVALID)?;
    let project = |p: &Value| -> Result<[f64; 3], String> {
        let x = p[0].as_f64().ok_or(INVALID)?;
        let y = p[1].as_f64().ok_or(INVALID)?;
        let q = frame.project([x, y, z]);
        if !q.into_iter().all(f64::is_finite) {
            return Err(INVALID.into());
        }
        Ok(q)
    };
    let (first, rest) = points.split_first().ok_or(INVALID)?;
    let mut a = project(first)?;
    let mut nearest = f64::INFINITY;
    for point in rest.iter().chain(std::iter::once(first)) {
        let b = project(point)?;
        nearest = nearest.min(segment_distance(seed, a, b));
        a = b;
    }
    Ok(nearest)
}

impl Editor {
    pub fn step_rims(&self) -> Result<StepRims, String> {
        Ok(StepRims {
            snapshot: Some(Snapshot::new(self)?),
            profiles: self.step_profiles()?,
        })
    }

    /// The host passes the live canvas frame, its pitch and CSS coordinates
    /// relative to that canvas. A missing projection has no fallback.
    pub fn pick_step_at(
        &mut self,
        rims: &StepRims,
        frame: Option<&Frame>,
        pitch: f64,
        seed: [f64; 2],
    ) -> Result<(), String> {
        let frame = frame.filter(|_| pitch.cos().abs() <= 1e-6).ok_or(TOP)?;
        if !rims.current(self) {
            return Err(STALE.into());
        }
        let hole = rims.hit(frame, pitch, seed)?;
        self.toggle_step_center(&hole)
    }
}

impl StepRims {
    /// Geometry only. The caller owns the current draft and pointer lifetime.
    pub fn hit(&self, frame: &Frame, pitch: f64, seed: [f64; 2]) -> Result<Value, String> {
        if !(pitch.cos().abs() <= 1e-6) {
            return Err(TOP.into());
        }
        if !seed.into_iter().all(f64::is_finite) {
            return Err(STALE.into());
        }
        let mut hits = Vec::new();
        for profile in &self.profiles {
            let d = distance(seed, frame, profile)?;
            if d <= 10. {
                hits.push(json!({"kind":"step","profile":profile,"distance":d}));
            }
        }
        holes::probe(&json!({"action":"pick","hits":hits}), &|| false)
    }
}
