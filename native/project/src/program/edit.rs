//! Edit, park, restore, discard and save detached inputs. Only Save promotes a preview.
use super::*;

fn restore<T>(
    mut input: Value,
    id: Option<u64>,
    parked: bool,
    mut preview: Option<Arc<Outcome<T>>>,
) -> Editor<T> {
    for key in ["id", "selected"] {
        input.as_object_mut().unwrap().shift_remove(key);
    }
    if id.is_some() || parked {
        // Both raster operations can carry results from a fixed grid. Only
        // restore a preview when opening the draft preserves the input.
        let p = &input["parameters"];
        let prior = (preview.is_some() && matches!(p["operation"].as_str(), Some("rough" | "parallel")))
            .then(|| p.clone());
        effective(&mut input);
        if prior.is_some_and(|p| p != input["parameters"]) {
            preview = None;
        }
    }
    input["editingId"] = json!(id);
    input["editingDirty"] = json!(parked && id.is_some());
    input["pending"] = json!(parked && id.is_none());
    Editor {
        key: Ticket::issue(),
        baseline: (!parked).then(|| input.clone()),
        input,
        preview,
        changes: DraftChanges::default(),
        collision: false,
    }
}

impl<T> Program<T> {
    pub fn editing_id(&self) -> Option<u64> {
        self.active()?["editingId"].as_u64()
    }
    pub fn editing_dirty(&self) -> bool {
        self.active().is_some_and(|a| a["editingDirty"] == true)
    }
    pub fn pending(&self) -> bool {
        self.active().is_some_and(|a| a["pending"] == true)
    }
    pub fn active(&self) -> Option<&Value> {
        self.editor.as_ref().map(|e| &e.input)
    }
    pub fn preview(&self) -> Option<&T> {
        self.editor.as_ref()?.preview.as_ref().map(|r| &r.value)
    }

    pub(super) fn can_open(&self) -> Result<(), Refusal> {
        self.idle()?;
        if self.guards.rotation {
            return Err(Refusal::Rotation);
        }
        if self.guards.library_dirty {
            return Err(Refusal::Library);
        }
        Ok(())
    }
    fn park(&mut self, replace_new: bool) -> Result<(), Refusal> {
        if self.editing_dirty() || self.pending() {
            let input = self.active().unwrap().clone();
            self.shelf
                .park(input, self.rows.len(), replace_new)
                .map_err(|e| match e {
                    drafts::DraftError::Limit => Refusal::Limit,
                    _ => Refusal::Invalid,
                })?;
            self.changes.mark();
        }
        self.editor = None;
        self.simulation_epoch += 1;
        Ok(())
    }

    /// defaults come from the operation's controls and library, already resolved.
    pub fn start(&mut self, defaults: Value) -> Result<(), Refusal> {
        self.can_open()?;
        if self.guards.external_dependency {
            return Err(Refusal::External);
        }
        validate(&defaults)?;
        let p = &defaults["parameters"];
        let family = p["operation"].as_str().unwrap();
        if !self.guards.model.new_operation(family) {
            return Err(Refusal::Family);
        }
        if self.pending() {
            let old = &self.active().unwrap()["parameters"];
            if drafts::resume_family(
                old["operation"].as_str().unwrap(),
                family,
                old["rotaryFinish"].is_object(),
                p["rotaryFinish"].is_object(),
            ) {
                return Ok(());
            }
        }
        if self.rows.len() + self.shelf.count() + usize::from(self.pending()) >= 20 {
            return Err(Refusal::Limit);
        }
        self.park(false)?;
        self.editor = Some(restore(defaults, None, false, None));
        self.highlight = None;
        self.choices.edit(None);
        Ok(())
    }
    pub fn edit(&mut self, id: u64) -> Result<(), Refusal> {
        self.can_open()?;
        let i = self.index(id)?;
        if self.editing_id() == Some(id) && self.editing_dirty() {
            return Ok(());
        }
        self.park(false)?;
        self.editor = Some(if let Some(input) = self.shelf.take_edit(id) {
            self.changes.mark();
            restore(input, Some(id), true, None)
        } else {
            restore(
                self.rows[i].input.clone(),
                Some(id),
                false,
                self.rows[i].result.clone(),
            )
        });
        self.choices.edit(Some(id));
        self.highlight = Some(id);
        Ok(())
    }
    pub fn resume(&mut self, index: usize) -> Result<(), Refusal> {
        self.can_open()?;
        if index >= self.shelf.count() {
            return Err(Refusal::Missing);
        }
        self.park(true)?;
        let input = self.shelf.take_new(index).ok_or(Refusal::Missing)?;
        self.changes.mark();
        self.editor = Some(restore(input, None, true, None));
        self.highlight = None;
        self.choices.edit(None);
        Ok(())
    }
    pub fn discard_parked(&mut self, index: usize) -> Result<(), Refusal> {
        self.idle()?;
        if self.guards.rotation {
            return Err(Refusal::Rotation);
        }
        self.shelf.take_new(index).ok_or(Refusal::Missing)?;
        self.changes.mark();
        Ok(())
    }
    pub fn discard(&mut self) -> Result<(), Refusal> {
        self.idle()?;
        self.editor.take().ok_or(Refusal::Missing)?;
        self.choices.edit(None);
        self.highlight = None;
        self.simulation_epoch += 1;
        self.changes.mark();
        Ok(())
    }
    pub(super) fn changed(&mut self, parameters: bool, field: Option<&str>) {
        let e = self.editor.as_mut().unwrap();
        if parameters {
            e.preview = None;
            e.collision = false;
        }
        let matches = e.baseline.as_ref().is_some_and(|b| {
            [
                "parameters",
                "name",
                "toolNumber",
                "coolant",
                "needsAreaReview",
            ]
            .iter()
            .all(|k| b[*k] == e.input[*k])
        });
        let pending = e.changes.change(matches, &mut self.changes);
        let saved = !e.input["editingId"].is_null();
        e.input["editingDirty"] = json!(saved && pending);
        e.input["pending"] = json!(!saved && pending);
        self.choices.change(
            field,
            &e.input["parameters"],
            e.input["toolNumber"].as_u64().unwrap_or(0),
        );
        self.simulation_epoch += 1;
    }
    pub fn change(&mut self, p: Value, trusted_field: Option<&str>) -> Result<(), Refusal> {
        if self.guards.io || self.guards.inactive {
            return Err(Refusal::Busy);
        }
        let e = self.editor.as_ref().ok_or(Refusal::Missing)?;
        if p["operation"] != e.input["parameters"]["operation"] {
            return Err(Refusal::Family);
        }
        let mut input = e.input.clone();
        input["parameters"] = p;
        validate(&input)?;
        self.cancel();
        self.editor.as_mut().unwrap().input = input;
        self.changed(true, trusted_field);
        Ok(())
    }
    pub fn metadata(
        &mut self,
        name: &str,
        tool: u64,
        coolant: Option<&str>,
    ) -> Result<(), Refusal> {
        self.idle()?;
        let e = self.editor.as_mut().ok_or(Refusal::Missing)?;
        if !(1..=999).contains(&tool) {
            return Err(Refusal::Invalid);
        }
        let number_changed = e.input["toolNumber"] != tool;
        let p = &mut e.input["parameters"];
        let joint = p["operation"] == "trace"
            && matches!(p["tool"].as_str(), Some("dovetail" | "t-slot" | "keyhole"))
            && p["slotMode"] != "hanger"
            && p["jointType"] == "male";
        let rough = p["tool"] == "form" && p.get("formRoughTool").is_some();
        if number_changed && rough {
            p["formFinishNumber"] = json!(tool);
        }
        if number_changed && joint {
            p["jointFinishNumber"] = json!(tool);
        }
        e.input["name"] = json!(name);
        e.input["toolNumber"] = json!(tool);
        e.input["coolant"] = json!(coolant);
        self.changed(number_changed && (joint || rough), Some("tool-number"));
        Ok(())
    }
    pub fn choose(&mut self, event: drafts::plunge::Selection) -> Result<(), Refusal> {
        self.idle()?;
        let e = self.editor.as_ref().ok_or(Refusal::Missing)?;
        self.check_intent(&e.input["parameters"])?;
        self.choices.select(
            event,
            &e.input["parameters"],
            e.input["toolNumber"].as_u64().unwrap_or(0),
        );
        Ok(())
    }
    pub fn review(&mut self, leads_pending: bool) -> Result<(), Refusal> {
        self.idle()?;
        let e = self.editor.as_mut().ok_or(Refusal::Missing)?;
        drafts::confirm_region(&e.input["parameters"], leads_pending).map_err(Refusal::Area)?;
        e.input["needsAreaReview"] = json!(false);
        self.changed(true, None);
        Ok(())
    }

    /// The adapter and document gate own session identity and receipt checks.
    /// An unacknowledged revision must stay dirty.
    #[cfg(feature = "timing")]
    pub(crate) fn acknowledge_save(&mut self, revision: u64) -> Result<(), Refusal> {
        self.idle()?;
        if self.changes.revision != revision || self.active().is_some() || !self.shelf.is_empty() {
            return Err(Refusal::Stale);
        }
        self.changes.dirty = false;
        Ok(())
    }

    /// validate_sequence is supplied by the domain (including wrapped and
    /// indexed restrictions). Complete the check before touching the live list.
    pub fn save(
        &mut self,
        validate_sequence: impl FnOnce(&[&Value]) -> bool,
    ) -> Result<u64, Refusal> {
        self.save_resolved(None, validate_sequence)
    }

    /// app.js saveOperation takes result.p on success and captured fields
    /// otherwise. Normalize the detached row here, never through change(),
    /// which would count an additional edit and invalidate the preview.
    pub(crate) fn save_resolved(
        &mut self,
        fields: Option<Value>,
        validate_sequence: impl FnOnce(&[&Value]) -> bool,
    ) -> Result<u64, Refusal> {
        self.can_calculate()?;
        let e = self.editor.as_ref().ok_or(Refusal::Missing)?;
        if !self.pending() && !self.editing_dirty() && e.preview.is_none() && !e.collision {
            return Err(Refusal::Pending);
        }
        let editing = self.editing_id();
        let id = editing.unwrap_or(self.next_id);
        if id >= (1 << 53)
            || self.rows.len() + self.shelf.count() + usize::from(editing.is_none()) > 20
        {
            return Err(Refusal::Limit);
        }
        let mut input = e.input.clone();
        for k in [
            "editingId",
            "editingDirty",
            "pending",
            "rotationPending",
            "rotationInputs",
            "collisionBlocked",
        ] {
            input.as_object_mut().unwrap().shift_remove(k);
        }
        if let Some(fields) = fields {
            let original = &input["parameters"];
            if original["operation"] != "face"
                || fields["operation"] != original["operation"]
                || fields["diameter"] != original["diameter"]
            {
                return Err(Refusal::Invalid);
            }
            input["parameters"] = fields;
        }
        validate(&input)?;
        self.check_intent(&input["parameters"])?;
        if self.guards.model.assembly
            && input["parameters"]["assemblyIds"]
                .as_array()
                .is_none_or(Vec::is_empty)
        {
            return Err(Refusal::Invalid);
        }
        input["id"] = json!(id);
        input["selected"] = json!(editing.is_none() || self.rows[self.index(id)?].included());
        let name = input["name"].as_str().unwrap_or("").trim();
        input["name"] = json!(if name.is_empty() {
            default_name(&input["parameters"]["operation"])
        } else {
            name
        });
        let mut row = Row::new(input);
        row.result = e.preview.clone();
        row.collision = e.collision;
        let mut next = self.rows.clone();
        let mut changed = vec![];
        if let Some(id) = editing {
            let i = self.index(id)?;
            if row.p()["operation"] != next[i].p()["operation"] {
                return Err(Refusal::Family);
            }
            if !matches!((&row.result,&next[i].result),(Some(a),Some(b)) if Arc::ptr_eq(a,b)) {
                changed.push(id);
            }
            next[i] = row;
        } else {
            next.push(row);
        }
        dependencies::invalidate(&mut next, &self.rows, &changed);
        if !validate_sequence(&next.iter().map(|r| &r.input).collect::<Vec<_>>()) {
            return Err(Refusal::Sequence);
        }
        self.choices.save(
            id,
            &e.input["parameters"],
            e.input["toolNumber"].as_u64().unwrap(),
        );
        self.choices.edit(None);
        self.rows = next;
        self.next_id += u64::from(editing.is_none());
        self.editor = None;
        self.highlight = Some(id);
        self.simulation_epoch += 1;
        self.changes.mark();
        Ok(id)
    }
}

// Persisted authored defaults from ncDefaultNames, translated only at presentation.
pub(super) fn default_name(family: &Value) -> &'static str {
    match family.as_str().unwrap() {
        "screwSeat" => "Alojamentos de parafusos",
        "bore" => "Fresamento de furos",
        "chamfer" => "Chanfro 2D",
        "tap" => "Rosqueamento com macho",
        "thread" => "Rosqueamento com fresa",
        "scallop" => "Crista Constante",
        "zContour" => "Contorno 3D em Z",
        "vcarve" => "Entalhe em V",
        "photo" => "Photo V-Carve",
        "trace" => "Gravação em Linha",
        "adaptive2d" => "Adaptativo 2D (experimental)",
        "drill" => "Furação",
        "adaptive3d" => "Desbaste 3D",
        "contours2d" => "Desbaste 2D",
        "profile2d" => "Contorno 2D",
        "face" => "Faceamento",
        "rough" => "Desbaste em camadas",
        "parallel" => "Paralelo 3D",
        _ => unreachable!("validated family"),
    }
}
