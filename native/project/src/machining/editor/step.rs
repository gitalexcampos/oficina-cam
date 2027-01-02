//! STEP selections and reviewSTEPDrillingHeights from app.js.
//! The two host snapshots are immutable for the lifetime of this Editor.
//! Reopening the same bytes issues a different session ticket.
use super::*;
use centers::xy;
pub(super) mod zero;
mod edges;
pub use edges::StepEdges;
mod pick;
pub use pick::StepRims;
mod view;
pub use view::StepView;

const STALE: &str = "O modelo ou a seleção mudou. Revise as alturas novamente.";
const MISSING: &str =
    "Selecione somente furos STEP com profundidade identificada para usar a sugestão.";
const LIMITS: &str = "Referências e deslocamentos dos limites de usinagem inválidos.";

pub(super) struct Source {
    project: Value,
    original: Value,
}
impl Source {
    pub(super) fn original_matches(&self, model: &Value) -> bool {
        let step = &self.project["step"];
        step["encoding"] == "base64"
            && step["data"].as_str().is_some_and(|data| !data.is_empty())
            && step["toleranceMM"].as_f64().is_some_and(|v| v.is_finite() && v > 0.)
            && step["toleranceMM"] == model["cadTessellationToleranceMM"]
            && &self.original == model
    }
    pub(super) fn take(fields: &mut serde_json::Map<String, Value>) -> Option<Self> {
        let original = fields.shift_remove("originalModel").unwrap_or(Value::Null);
        let project = fields.shift_remove("projectSource")?;
        project["step"]
            .is_object()
            .then_some(Self { project, original })
    }
}

pub struct StepRow {
    hole: Value,
    pub work: [f64; 3],
    pub diameter: f64,
    pub selected: bool,
    pub depth: Option<f64>,
    pub kind: &'static str,
}

struct Snapshot {
    selection: Selection,
    epoch: u64,
}
impl Snapshot {
    fn new(editor: &Editor) -> Result<Self, String> {
        Ok(Self {
            selection: editor.selection(editor.program.active().ok_or(MISSING)?),
            epoch: editor.program.simulation_epoch(),
        })
    }
    fn current(&self, editor: &Editor) -> bool {
        editor.step_available()
            && self.epoch == editor.program.simulation_epoch()
            && editor
                .program
                .active()
                .is_some_and(|row| self.selection.matches(&editor.selection(row)))
    }
}

pub struct StepList {
    snapshot: Snapshot,
    rows: Vec<StepRow>,
    pub truncated: bool,
}
impl StepList {
    pub fn rows(&self) -> &[StepRow] {
        &self.rows
    }
    pub fn current(&self, editor: &Editor) -> bool {
        self.snapshot.current(editor)
    }
}

/// Local, non-serializable review. Closing the dialog simply drops this value.
pub struct StepReview {
    session: Ticket,
    assembly_ids: Option<Vec<Value>>,
    holes: Value,
    suggestion: Value,
}
impl StepReview {
    pub fn available(p: &Value) -> bool {
        matches!(p["operation"].as_str(), Some("drill" | "bore" | "thread"))
            && !(p["operation"] == "drill"
                && matches!(
                    p["drillCycle"].as_str(),
                    Some("center" | "countersink" | "ream")
                ))
            && p["drillHoles"]
                .as_array()
                .is_some_and(|holes| holes.iter().any(|h| h["kind"] == "step"))
    }

    fn suggest(p: &Value, profiles: Vec<Value>, origin_z: f64) -> Result<Value, String> {
        let input = json!({"action":"suggest","holes":p["drillHoles"],"profiles":profiles,
            "stockTop":p["top"],"originZ":origin_z});
        holes::probe(&input, &|| false)
    }

    // The placement panel issues a new identity on every scene or draft edit.
    // Re-read all selected instances, even entries outside the visible list.
    pub fn for_assembly(
        session: &Ticket,
        layout: &Value,
        p: &Value,
        ids: &[Value],
    ) -> Result<Self, String> {
        if !Self::available(p)
            || ids.is_empty()
            || !p["rotaryAngle"].is_null()
            || !p["originGeometry"].is_null()
        {
            return Err(MISSING.into());
        }
        let targets = p["assemblyIds"].as_array().ok_or(MISSING)?;
        if ids.len() != targets.len() || !targets.iter().all(|id| ids.contains(id)) {
            return Err(MISSING.into());
        }
        let (origin, _) = setup::reference(layout, p)?;
        let profiles = assembly::assembly_step_profiles(layout, ids, true, &|| false)?;
        Ok(Self {
            session: session.clone(),
            assembly_ids: Some(ids.to_vec()),
            holes: p["drillHoles"].clone(),
            suggestion: Self::suggest(p, profiles, origin.position[2])?,
        })
    }

    pub fn apply_assembly(
        &self,
        session: &Ticket,
        layout: &Value,
        p: &Value,
        ids: &[Value],
        tip: &str,
    ) -> Result<Value, String> {
        if !self.session.matches(session)
            || self.assembly_ids.as_deref() != Some(ids)
            || self.holes != p["drillHoles"]
        {
            return Err(STALE.into());
        }
        let live = Self::for_assembly(session, layout, p, ids)?;
        self.confirm(p.clone(), &layout["size"], &live.suggestion, tip)
    }

    pub fn suggestion(&self) -> &Value {
        &self.suggestion
    }
    pub fn tip(&self) -> f64 {
        let bottom = self.suggestion["bottomZ"].as_f64().unwrap();
        ((bottom - 1e-10) * 1000.).ceil() / 1000.
    }
}

impl Editor {
    pub(super) fn step_profiles(&self) -> Result<Vec<Value>, String> {
        let source = self
            .step
            .as_ref()
            .filter(|_| self.step_available())
            .ok_or(MISSING)?;
        assembly::step_profiles_for_model(&source.project, &source.original, &self.source["model"])
    }

    /// Invalidate a transient height notice on the same edits as the preview.
    pub fn step_revision(&self) -> u64 {
        self.program.simulation_epoch()
    }

    pub fn step_available(&self) -> bool {
        self.step.is_some() && self.has_centers() && self.source["model"]["dxf"].is_null()
    }
    pub fn step_heights_available(&self) -> bool {
        self.step_available() && self.parameters().is_some_and(StepReview::available)
    }

    pub fn step_list(&self) -> Result<StepList, String> {
        let source = self
            .step
            .as_ref()
            .filter(|_| self.step_available())
            .ok_or(MISSING)?;
        let p = self.parameters().ok_or(MISSING)?;
        let selected = p["drillHoles"].as_array().ok_or(MISSING)?;
        let (profiles, entries) = holes::step_drill_list(
            &source.project,
            &source.original,
            &self.source["model"],
            p,
            selected,
            &|| false,
        )?;
        let truncated = profiles.len() > entries.len();
        let mut rows = Vec::with_capacity(entries.len());
        for (entry, mut candidate) in profiles.into_iter().zip(entries) {
            let d = &entry.profile["drilling"];
            let kind = match d["type"].as_str() {
                Some("blind") => "Furo cego",
                Some("through") => "Furo passante",
                _ => "Profundidade não identificada",
            };
            rows.push(StepRow {
                work: serde_json::from_value(candidate["work"].take()).map_err(|_| MISSING)?,
                selected: candidate["selected"] == true,
                diameter: candidate["hole"]["radius"].as_f64().ok_or(MISSING)? * 2.,
                depth: d["entryZ"]
                    .as_f64()
                    .zip(d["bottomZ"].as_f64())
                    .map(|(a, b)| a - b),
                kind,
                hole: candidate["hole"].take(),
            });
        }
        Ok(StepList {
            snapshot: Snapshot::new(self)?,
            rows,
            truncated,
        })
    }

    pub fn toggle_step(&mut self, list: &StepList, index: usize) -> Result<(), String> {
        if !list.current(self) {
            return Err(STALE.into());
        }
        let candidate = &list.rows.get(index).ok_or(STALE)?.hole;
        self.toggle_step_center(candidate)
    }

    fn toggle_step_center(&mut self, candidate: &Value) -> Result<(), String> {
        let [x, y] = xy(candidate).ok_or(STALE)?;
        let mut p = self.parameters().ok_or(STALE)?.clone();
        let selected = p["drillHoles"].as_array_mut().ok_or(STALE)?;
        let duplicate = selected
            .iter()
            .position(|h| xy(h).is_some_and(|[a, b]| indexed_hypot(a - x, b - y) < 0.0005));
        if let Some(i) = duplicate {
            selected.remove(i);
        } else {
            if selected.len() >= 1000 {
                return Err("Selecione de 1 a 1000 centros para furar.".into());
            }
            selected.push(candidate.clone());
        }
        self.replace_centers(p)
    }

    fn step_suggestion(&self) -> Result<Value, String> {
        let source = self
            .step
            .as_ref()
            .filter(|_| self.step_heights_available())
            .ok_or(MISSING)?;
        let p = self.parameters().ok_or(MISSING)?;
        let model = &self.source["model"];
        let (origin, _) = setup::reference(model, p)?;
        let profiles =
            holes::step_holes_for_model(&source.project, &source.original, model, &|| false)?;
        let profiles = profiles.into_iter().map(|v| v.profile).collect::<Vec<_>>();
        StepReview::suggest(p, profiles, origin.position[2])
    }

    pub fn review_step(&self) -> Result<StepReview, String> {
        Ok(StepReview {
            session: self.session.clone(),
            assembly_ids: None,
            holes: self.parameters().ok_or(MISSING)?["drillHoles"].clone(),
            suggestion: self.step_suggestion()?,
        })
    }

    pub fn apply_step(&mut self, review: &StepReview, tip: &str) -> Result<(), String> {
        let p = self.parameters().ok_or(STALE)?.clone();
        if review.assembly_ids.is_some()
            || !review.session.matches(&self.session)
            || p["drillHoles"] != review.holes
        {
            return Err(STALE.into());
        }
        let live = self.step_suggestion()?;
        let next = review.confirm(p, &self.source["model"]["size"], &live, tip)?;
        self.change(next, None)
    }
}

impl StepReview {
    fn confirm(
        &self,
        mut p: Value,
        size: &Value,
        live: &Value,
        tip: &str,
    ) -> Result<Value, String> {
        if *live != self.suggestion {
            return Err(STALE.into());
        }
        let tip = tip
            .trim()
            .parse::<f64>()
            .ok()
            .filter(|v| v.is_finite())
            .ok_or(LIMITS)?;
        p["limitTopRef"] = json!("stock-top");
        p["limitTopOffset"] = live["topOffset"].clone();
        p["limitBottomRef"] = json!("custom");
        p["limitBottomOffset"] = json!(tip);
        let input = json!({"p":p,"model":{"size":size}});
        let (_, limits) = setup::setup(&input)?;
        if p["operation"] == "drill" {
            let depth =
                limits["top"].as_f64().ok_or(LIMITS)? - limits["bottom"].as_f64().ok_or(LIMITS)?;
            if depth > p["flute"].as_f64().ok_or(LIMITS)? + 1e-9 {
                return Err("A profundidade da ponta excede o comprimento útil da broca.".into());
            }
        } else {
            p["blankConfirmed"] = json!(false);
        }
        Ok(p)
    }
}
