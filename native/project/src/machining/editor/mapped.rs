//! P16. Map the hit triangle of a single, unchanged STEP to an OCCT face.
//! No XY union, cutter geometry, stored approval or calculation output.
use super::*;

const UNKNOWN: &str = "Não foi possível identificar a face CAD selecionada.";
const EMPTY: &str = "Clique sobre a superfície da peça.";

pub struct MappedFaces {
    session: Ticket,
    vertices: Vec<f64>,
    ranges: Vec<(usize, usize, String)>,
    ids: std::collections::HashSet<String>,
}

impl Editor {
    pub fn mapped_area(&self) -> bool {
        let Some(p) = self.parameters() else {
            return false;
        };
        self.step.is_some()
            && self.setup_available()
            && self.source["model"].get("dxf").is_none()
            && p["operation"] == "parallel"
            && p["areaMode"] == "faces"
            && p.get("workbench").is_none_or(|v| v == "xyz")
            && p.get("cadParallelFaces").is_none()
            && p.get("areaFaces")
                .is_none_or(|v| v.as_array().is_some_and(Vec::is_empty))
            && p.get("cadFaces").is_none_or(|v| v.is_array())
    }

    pub fn mapped_faces(&self) -> Option<MappedFaces> {
        let model = &self.source["model"];
        if !self.mapped_area() || !self.step.as_ref()?.original_matches(model) {
            return None;
        }
        let entries = model["cadFaceRanges"]
            .as_array()
            .filter(|v| !v.is_empty())?;
        let size = model["triangles"].as_array()?.len();
        let mut ids = std::collections::HashSet::new();
        let mut ambiguous = std::collections::HashSet::new();
        let mut ranges = Vec::with_capacity(entries.len());
        let mut next = 0;
        for row in entries {
            let id = row["id"].as_str().filter(|id| !id.is_empty())?;
            let first = usize::try_from(row["first"].as_u64()?).ok()?;
            let last = usize::try_from(row["last"].as_u64()?).ok()?;
            if first < next || last < first || last >= size {
                return None;
            }
            next = last + 1;
            if !ids.insert(id.to_string()) {
                ambiguous.insert(id);
            }
            ranges.push((first, last, id.to_string()));
        }
        for duplicate in ambiguous {
            ids.remove(duplicate);
        }
        Some(MappedFaces {
            session: self.session.clone(),
            vertices: StepView::vertices(model).ok()?,
            ranges,
            ids,
        })
    }
}

impl MappedFaces {
    pub fn vertices(&self) -> &[f64] {
        &self.vertices
    }
    fn id_at(&self, index: usize) -> Option<&str> {
        let at = self.ranges.partition_point(|(_, last, _)| *last < index);
        let (first, _, id) = self.ranges.get(at)?;
        (*first <= index && self.ids.contains(id)).then_some(id)
    }

    fn current<'a>(&self, editor: &'a Editor) -> Result<&'a Value, String> {
        if !self.session.matches(&editor.session) || !editor.mapped_area() {
            return Err(UNKNOWN.into());
        }
        editor.parameters().ok_or_else(|| UNKNOWN.to_string())
    }

    pub fn view(&self, editor: &Editor) -> Result<StepView, String> {
        StepView::mapped(&editor.source["model"], self.current(editor)?)
    }

    fn resolve(&self, editor: &Editor, p: &Value) -> Result<Value, String> {
        let empty = json!([]);
        let ids = p.get("cadFaces").unwrap_or(&empty);
        let mut data = selection::cad_faces_for(&editor.source["model"], ids)?;
        data["cadFaces"] = ids.clone();
        Ok(data)
    }

    pub fn selected(&self, editor: &Editor) -> Result<Value, String> {
        self.resolve(editor, self.current(editor)?)
    }

    pub fn toggle(
        &self,
        editor: &mut Editor,
        revision: u64,
        index: Option<usize>,
    ) -> Result<(), String> {
        if revision != editor.step_revision() {
            return Err("REQUEST_EXPIRED".to_string());
        }
        let p = self.current(editor)?;
        let id = self.id_at(index.ok_or(EMPTY)?).ok_or(UNKNOWN)?;
        let mut ids = self.resolve(editor, p)?["cadFaces"]
            .as_array()
            .ok_or(UNKNOWN)?
            .clone();
        if ids.iter().any(|v| v == id) {
            ids.retain(|v| v != id);
        } else {
            ids.push(json!(id));
        }
        let mut next = p.clone();
        if ids.is_empty() {
            next.as_object_mut()
                .ok_or(UNKNOWN)?
                .shift_remove("cadFaces");
        } else {
            next["cadFaces"] = Value::Array(ids);
        }
        self.resolve(editor, &next)?;
        if let Some(leads) = next.get_mut("leads").and_then(Value::as_object_mut) {
            leads.shift_remove("precleared");
        }
        editor.change(next, None)
    }
}
