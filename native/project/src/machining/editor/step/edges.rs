//! V-IMP. Horizontal STEP edge and chain selection on the original XYZ part.
//! Never use mesh edges, a returned trajectory or a saved line as a candidate.
use super::*;
use oficina_parity::render::guides::Frame;
use std::collections::HashSet;

const INVALID: &str = "Selecione arestas válidas para o Chanfro 2D.";
const EXPIRED: &str = "REQUEST_EXPIRED";

pub struct StepEdges {
    session: Ticket,
    triangles: Vec<[f64; 9]>,
    lines: Vec<Value>,
    loops: Vec<Value>,
}

impl Editor {
    pub fn edge_area(&self) -> bool {
        self.step.is_some()
            && self.setup_available()
            && self.source["model"].get("dxf").is_none()
            && self.parameters().is_some_and(|p| {
                p["operation"] == "chamfer"
                    && p["areaMode"] == "model-lines"
                    && p.get("workbench").is_none_or(|k| k == "xyz")
                    && ["cadProfile", "cadProfiles", "cadFaces", "cadParallelFaces"]
                        .iter()
                        .all(|key| p.get(*key).is_none())
                    && p.get("profileLines")
                        .is_none_or(|q| q.as_array().is_some_and(|v| v.len() <= 2000))
            })
    }

    pub fn step_edges(&self) -> Result<StepEdges, String> {
        let source = self
            .step
            .as_ref()
            .filter(|_| self.edge_area())
            .ok_or(INVALID)?;
        let model = &self.source["model"];
        if !source.original_matches(model) {
            return Err(INVALID.into());
        }
        let triangles: Vec<[f64; 9]> =
            serde_json::from_value(model["triangles"].clone()).map_err(|_| INVALID)?;
        let (lines, circles) = assembly::chamfer_targets(&source.project, &source.original, model)?;
        if lines.is_empty() {
            return Err(INVALID.into());
        }
        let mut loops = vec![];
        for profile in circles {
            let mut points: Vec<_> = profile["points"]
                .as_array()
                .ok_or(INVALID)?
                .iter()
                .map(|q| json!([q[0], q[1], profile["z"]]))
                .collect();
            if points.len() < 3 {
                continue;
            }
            let a = points[0].clone();
            points.push(a.clone());
            loops.push(
                json!({"a":a,"b":a,"arc":profile["circle"],"points":points,"profile":profile}),
            );
        }
        let set = StepEdges {
            session: self.session.clone(),
            triangles,
            lines,
            loops,
        };
        set.selected(self)?;
        Ok(set)
    }
}

impl StepEdges {
    fn current<'a>(&self, editor: &'a Editor) -> Result<&'a Value, String> {
        if !self.session.matches(&editor.session) || !editor.edge_area() {
            return Err(EXPIRED.into());
        }
        editor.parameters().ok_or_else(|| EXPIRED.into())
    }
    pub fn vertices(&self) -> &[f64] {
        self.triangles.as_flattened()
    }
    pub fn view(&self, editor: &Editor) -> Result<StepView, String> {
        StepView::mapped(&editor.source["model"], self.current(editor)?)
    }
    pub fn lines(&self) -> &[Value] {
        &self.lines
    }
    pub fn selected(&self, editor: &Editor) -> Result<Vec<Value>, String> {
        let p = self.current(editor)?;
        let mut seen = HashSet::new();
        let mut out = Vec::new();
        for saved in p["profileLines"].as_array().into_iter().flatten() {
            if !seen.insert(&saved["id"]) {
                return Err(INVALID.into());
            }
            let edge = self
                .lines
                .iter()
                .find(|v| v["id"] == saved["id"])
                .filter(|v| selection::restored(saved, v))
                .ok_or(INVALID)?;
            out.push(edge.clone());
        }
        if let Some(sides) = p.get("chamferSides") {
            let mut chosen = HashSet::new();
            for item in sides.as_array().ok_or(INVALID)? {
                if item.as_object().is_none_or(|v| v.len() != 2)
                    || !seen.contains(&item["id"])
                    || !chosen.insert(&item["id"])
                    || !matches!(item["side"].as_str(), Some("left" | "right"))
                {
                    return Err("Confira o lado de corte de cada aresta selecionada.".into());
                }
            }
        }
        Ok(out)
    }

    /// Explicit side for a single open edge. No inference from a mesh or chain.
    pub fn side(
        &self,
        editor: &mut Editor,
        revision: u64,
        side: Option<&str>,
    ) -> Result<(), String> {
        if revision != editor.step_revision() {
            return Err(EXPIRED.into());
        }
        let selected = self.selected(editor)?;
        let [edge] = selected.as_slice() else {
            return Err(INVALID.into());
        };
        let id = edge["id"].as_str().ok_or(INVALID)?;
        self.assign_side(editor, revision, id, side)
    }

    fn checked_sides(&self, editor: &Editor, revision: u64) -> Result<Value, String> {
        if revision != editor.step_revision() {
            return Err(EXPIRED.into());
        }
        self.selected(editor)?;
        Ok(self.current(editor)?.clone())
    }

    /// Manual choices belong to the original oriented edge, never the row index.
    pub fn assign_side(
        &self,
        editor: &mut Editor,
        revision: u64,
        id: &str,
        side: Option<&str>,
    ) -> Result<(), String> {
        let mut p = self.checked_sides(editor, revision)?;
        if !p["profileLines"].as_array().is_some_and(|v| v.iter().any(|line| line["id"] == id)) {
            return Err(INVALID.into());
        }
        let mut choices = p["chamferSides"].as_array().cloned().unwrap_or_default();
        match side {
            Some(which @ ("left" | "right")) => {
                if let Some(item) = choices.iter_mut().find(|q| q["id"] == id) {
                    item["side"] = json!(which);
                } else {
                    choices.push(json!({"id":id, "side":which}));
                }
            }
            None => choices.retain(|q| q["id"] != id),
            _ => return Err(INVALID.into()),
        }
        if choices.is_empty() {
            p.as_object_mut().ok_or(INVALID)?.shift_remove("chamferSides");
        } else {
            p["chamferSides"] = Value::Array(choices);
        }
        Self::apply(editor, p)
    }

    pub fn clear_sides(&self, editor: &mut Editor, revision: u64) -> Result<(), String> {
        let mut p = self.checked_sides(editor, revision)?;
        p.as_object_mut().ok_or(INVALID)?.shift_remove("chamferSides");
        Self::apply(editor, p)
    }

    /// Form state only. No inference of a free side or clearance for a cut.
    pub fn side_mode(
        &self,
        editor: &mut Editor,
        revision: u64,
        automatic: bool,
        fallback: Option<&str>,
    ) -> Result<(), String> {
        let mut p = self.checked_sides(editor, revision)?;
        if let Some(side) = fallback {
            if automatic || p["chamferAutoSide"] == true || !matches!(side, "left" | "right") {
                return Err(INVALID.into());
            }
            p["profileLineSide"] = json!(side);
        }
        if automatic {
            p["chamferAutoSide"] = json!(true);
        } else {
            p.as_object_mut().ok_or(INVALID)?.shift_remove("chamferAutoSide");
        }
        Self::apply(editor, p)
    }

    pub fn toggle(
        &self,
        editor: &mut Editor,
        revision: u64,
        frame: &Frame,
        point: [f64; 2],
        chain: bool,
    ) -> Result<(), String> {
        if revision != editor.step_revision() || !point.iter().all(|v| v.is_finite()) {
            return Err(EXPIRED.into());
        }
        let mut p = self.current(editor)?.clone();
        let kind = if chain { "chain" } else { "edge" };
        let picked = selection::projected(
            &self.triangles,
            &|q| frame.project(q),
            point,
            kind,
            &self.lines,
            &self.loops,
        )?;
        // A full circle is a CAD profile. Do not turn a hit into an open segment.
        let edges = picked["lines"].as_array().ok_or("UNSUPPORTED_OPERATION")?;
        let previous = self.selected(editor)?;
        let z = previous.first().and_then(|q| q["a"][2].as_f64());
        let next = selection::toggle(previous, &edges.iter().collect::<Vec<_>>(), z)?;
        if let Some(line) = next.first().filter(|_| z.is_none()) {
            let delta = line["a"][2].as_f64().ok_or(INVALID)? - p["top"].as_f64().ok_or(INVALID)?;
            if !delta.is_finite() {
                return Err(INVALID.into());
            }
            // Number((z-stockTop).toFixed(6)), including exact half cases.
            p["limitTopRef"] = json!("stock-top");
            p["limitTopOffset"] = json!(fixed6(delta));
        }
        if let Some(sides) = p.get_mut("chamferSides").and_then(Value::as_array_mut) {
            sides.retain(|choice| next.iter().any(|line| line["id"] == choice["id"]));
            if sides.is_empty() {
                p.as_object_mut()
                    .ok_or(INVALID)?
                    .shift_remove("chamferSides");
            }
        }
        p["profileLines"] = Value::Array(next);
        Self::apply(editor, p)
    }
    fn apply(editor: &mut Editor, mut p: Value) -> Result<(), String> {
        p["blankConfirmed"] = json!(false);
        if let Some(leads) = p.get_mut("leads").and_then(Value::as_object_mut) {
            leads.shift_remove("precleared");
        }
        editor.change(p, None)
    }
}

fn fixed6(v: f64) -> f64 {
    let lower = (v.abs() * 1e6).floor();
    let up = v.abs().mul_add(1e6, -(lower + 0.5)) >= 0.;
    ((lower + f64::from(u8::from(up))) / 1e6).copysign(v)
}

#[cfg(test)]
mod tests {
    use super::fixed6;

    #[test]
    fn an_offset_rounds_as_to_fixed_just_below_a_tie() {
        assert_eq!(fixed6(5e-7), 0.);
        assert_eq!(fixed6(-0.0000775), -0.000077);
        assert_eq!(fixed6(0.0000125), 0.000013);
    }
}
