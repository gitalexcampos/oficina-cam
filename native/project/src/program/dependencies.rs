//! Transient dependencies in src/postprocessors/program.js. Selection is not a stock edit.
use super::*;

fn stock(p: &Value) -> bool {
    p["operation"] == "contours2d"
        || (p["operation"] == "adaptive3d" && p["restMachining"] == true)
        || p["rotaryFinish"]["useRest"] == true
}
fn single(p: &Value) -> bool {
    p.get("rotaryAngle").is_none()
        && p["rotaryFinish"].is_null()
        && p["cylinderTrace"].is_null()
        && p.get("assemblyIds").is_none()
}
fn future(p: &Value) -> bool {
    single(p)
        && p["areaMode"] == "faces"
        && matches!(p["operation"].as_str(), Some("contours2d" | "adaptive3d"))
}
fn setup(p: &Value) -> Value {
    let number = |k: &str| p[k].as_f64().unwrap_or(0.);
    let margin = |k: &str| p[k].as_f64().unwrap_or_else(|| number("margin"));
    let origin = p["originRef"].as_str().unwrap_or("model");
    let z = p["originZ"].as_str().unwrap_or("model-top");
    let point = if origin == "custom" {
        json!([p["originX"], p["originY"]])
    } else {
        json!(number("originPoint"))
    };
    json!([
        p["setupId"],
        p["workOffset"],
        p["top"],
        number("bottomMargin"),
        margin("marginX"),
        margin("marginY"),
        p["originAxis"].as_str().unwrap_or("x+"),
        origin,
        z,
        point,
        if z == "custom" {
            &p["originZValue"]
        } else {
            &Value::Null
        }
    ])
}

// Compare the intent of already validated drills in this setup, never their future paths.
fn drills<T>(rows: &[Row<T>], at: usize, p: &Value) -> Vec<Value> {
    let current = &rows[at].input;
    rows[at + 1..]
        .iter()
        .take_while(|r| {
            r.input["setupId"] == current["setupId"]
                && r.input["workOffset"] == current["workOffset"]
        })
        .filter(|r| {
            let d = r.p();
            !r.review()
                && !["disabled", "hidden", "excluded"]
                    .iter()
                    .any(|k| r.input[*k] == true)
                && r.input["enabled"] != false
                && d["operation"] == "drill"
                && d["tool"] == "drill"
                && d["drillKind"].as_str().unwrap_or("twist") == "twist"
                && matches!(d["drillCycle"].as_str(), Some("simple" | "peck"))
                && single(d)
                && d["areaMode"].as_str().unwrap_or("stock") == "stock"
                && d["drillHoles"].as_array().is_some_and(|a| !a.is_empty())
                && setup(p) == setup(d)
        })
        .map(|r| {
            let d = r.p();
            json!([
                d["diameter"],
                d["drillAngle"],
                d["drillCycle"],
                d["limitTopRef"],
                d["limitTopOffset"],
                d["limitBottomRef"],
                d["limitBottomOffset"],
                d["drillHoles"]
            ])
        })
        .collect()
}
pub(super) fn invalidate<T>(next: &mut [Row<T>], old: &[Row<T>], changed: &[u64]) {
    for i in 0..next.len() {
        let Some(at) = old.iter().position(|r| r.id() == next[i].id()) else {
            continue;
        };
        let p = next[i].p();
        let differs = |j: usize| {
            let r = &next[j];
            let was = &old[j];
            r.id() != was.id()
                || changed.contains(&r.id())
                || r.review()
                || r.p() != was.p()
                || !matches!((&r.result,&was.result),(Some(a),Some(b)) if Arc::ptr_eq(a,b))
        };
        if stock(p) && (i != at || (0..i).any(differs)) {
            let reason = if p["operation"] == "contours2d" {
                "Estoque das paredes alterado. Recalcule o acabamento."
            } else {
                "Estoque das operações anteriores alterado. Recalcule o desbaste restante."
            };
            next[i].invalidate(reason);
        } else if next[i].result.is_some() && future(p) && drills(old, at, p) != drills(next, i, p)
        {
            next[i].invalidate("Furação posterior alterada. Recalcule o desbaste.");
        }
    }
}

impl<T> Program<T> {
    pub(super) fn clear_dependent_preview(&mut self, targets: &[u64]) {
        let removed = self
            .editing_id()
            .is_some_and(|id| targets.contains(&id) || self.result(id).is_none());
        if let Some(e) = self.editor.as_mut() {
            let p = &e.input["parameters"];
            if stock(p)
                || (removed
                    && (future(p)
                        || e.input["editingId"]
                            .as_u64()
                            .is_some_and(|id| targets.contains(&id))))
            {
                e.preview = None;
            }
        }
    }

    pub fn move_row(&mut self, id: u64, up: bool) -> Result<(), Refusal> {
        self.allow_structure()?;
        let i = self.index(id)?;
        let j = i
            .checked_add_signed(if up { -1 } else { 1 })
            .filter(|&n| n < self.rows.len())
            .ok_or(Refusal::Missing)?;
        let old = self.rows.clone();
        self.rows.swap(i, j);
        invalidate(&mut self.rows, &old, &[]);
        self.clear_dependent_preview(&[]);
        self.changes.mark();
        self.simulation_epoch += 1;
        Ok(())
    }
    pub fn remove(&mut self, id: u64) -> Result<(), Refusal> {
        self.allow_structure()?;
        let i = self.index(id)?;
        let old = self.rows.clone();
        self.rows.remove(i);
        invalidate(&mut self.rows, &old, &[]);
        self.choices
            .retain(&self.rows.iter().map(Row::id).collect::<Vec<_>>());
        if self.highlight == Some(id) {
            self.highlight = None;
        }
        if self.editing_id() == Some(id) {
            self.editor = None;
            self.choices.edit(None);
        }
        self.clear_dependent_preview(&[]);
        self.changes.mark();
        self.simulation_epoch += 1;
        Ok(())
    }
    pub fn clear(&mut self) -> Result<(), Refusal> {
        self.allow_structure()?;
        self.rows.clear();
        self.choices.retain(&[]);
        self.highlight = None;
        if self.editing_id().is_some() {
            self.editor = None;
            self.choices.edit(None);
        }
        if let Some(e) = self.editor.as_mut() {
            e.preview = None;
        }
        self.changes.mark();
        self.simulation_epoch += 1;
        Ok(())
    }

    pub fn setup_changed(&mut self, setup: &Value) {
        self.shelf.update_setup(setup);
        for row in &mut self.rows {
            drafts::update_setup(&mut row.input["parameters"], setup);
            row.invalidate("Montagem alterada");
        }
        if let Some(e) = self.editor.as_mut() {
            drafts::update_setup(&mut e.input["parameters"], setup);
        }
        self.invalidate_editor();
    }
    // A preview made for G33.1 cannot be reused after a controller change.
    pub(crate) fn tapping_post_changed(&mut self) {
        for row in &mut self.rows {
            if row.p()["operation"] == "tap" {
                row.invalidate("Montagem alterada");
            }
        }
        self.invalidate_editor();
    }
    pub fn fixtures_changed(&mut self) {
        for row in &mut self.rows {
            row.invalidate("Fixadores alterados. Recalcule o percurso.");
            row.collision = false;
        }
        self.invalidate_editor();
    }
    /// Geometry remapping stays in the model domain. A successful match cannot
    /// waive a previously required manual review.
    pub fn model_changed(&mut self, mut remap: impl FnMut(&mut Value) -> bool) {
        for row in &mut self.rows {
            if remap(&mut row.input["parameters"]) {
                row.input["needsAreaReview"] = json!(true);
            }
            row.invalidate("Modelo atualizado");
        }
        if let Some(e) = self.editor.as_mut() {
            if remap(&mut e.input["parameters"]) {
                e.input["needsAreaReview"] = json!(true);
            }
        }
        self.shelf.transform(true, |p| {
            remap(p);
        });
        self.invalidate_editor();
    }
    fn invalidate_editor(&mut self) {
        self.cancel();
        if let Some(e) = self.editor.as_mut() {
            e.preview = None;
            e.collision = false;
        }
        self.simulation_epoch += 1;
        self.changes.mark();
    }
}
