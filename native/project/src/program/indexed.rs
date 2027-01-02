//! Saved 3+1 rows. Each one owns its pose, so the planar setup commands never
//! touch them (rotary-entry.js::repeat, saveOperation and applyProjectMachine).
use super::*;

impl<T> Program<T> {
    /// saveOperation with batchRows. Every angle of one draft enters together,
    /// or none does. Repeats carry no result and wait for a recalculation.
    pub(crate) fn append(
        &mut self,
        added: Vec<(Value, Option<Outcome<T>>)>,
    ) -> Result<Vec<u64>, Refusal> {
        self.can_calculate()?;
        self.allow_structure()?;
        if self.rows.len() + self.shelf.count() + added.len() > 20 {
            return Err(Refusal::Limit);
        }
        let mut rows = Vec::new();
        for (mut input, result) in added {
            validate(&input)?;
            self.check_location(&input["parameters"])?;
            let id = self.next_operation_id()? + rows.len() as u64;
            if id >= (1 << 53) {
                return Err(Refusal::Limit);
            }
            input["id"] = json!(id);
            input["selected"] = json!(true);
            let name = input["name"].as_str().unwrap_or("").trim();
            input["name"] = json!(if name.is_empty() {
                edit::default_name(&input["parameters"]["operation"])
            } else {
                name
            });
            let mut row = Row::new(input);
            row.result = result.map(Arc::new);
            rows.push(row);
        }
        let ids: Vec<_> = rows.iter().map(Row::id).collect();
        self.next_id += ids.len() as u64;
        self.highlight = ids.first().copied();
        self.rows.extend(rows);
        self.simulation_epoch += 1;
        self.changes.mark();
        Ok(ids)
    }

    /// The machine changed under every pose. Parameters, selection and the last
    /// failure stay. No toolpath calculated for the previous machine survives.
    pub(crate) fn machine_changed(&mut self, reason: &str) -> Result<(), Refusal> {
        self.idle()?;
        for row in &mut self.rows {
            row.invalidate(reason);
        }
        if let Some(e) = &mut self.editor {
            e.preview = None;
        }
        self.simulation_epoch += 1;
        self.changes.mark();
        Ok(())
    }

    pub fn reason(&self, id: u64) -> Option<&str> {
        self.rows[self.index(id).ok()?].reason.as_deref()
    }
}
