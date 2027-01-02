//! Both library entry points dispatch into one editor, even when two rows
//! use the same cutter. A delayed dialog cannot write into a replacement.
use super::*;
use crate::tooling::{Library, PresetPreview};
use drafts::plunge::Selection;
mod numbers;
pub(crate) use numbers::drill_kind;
pub use numbers::{ToolNumberPreview, ToolNumberRequest};

impl<T> Program<T> {
    pub fn editor_ticket(&self) -> Option<Ticket> {
        self.editor.as_ref().map(|e| e.key.clone())
    }

    fn target(&self, ticket: &Ticket) -> Result<&Value, Refusal> {
        self.can_open()?;
        let e = self.editor.as_ref().ok_or(Refusal::Missing)?;
        if !ticket.matches(&e.key) {
            return Err(Refusal::Stale);
        }
        Ok(&e.input)
    }

    /// Called only on the operator's explicit library command. Loading a
    /// project or displaying a suggestion never authorizes a cutter.
    pub fn use_tool(
        &mut self,
        ticket: &Ticket,
        library: &Library,
        shown: &Value,
        from_operation: bool,
    ) -> Result<(), Refusal> {
        let mut input = self.target(ticket)?.clone();
        let id = shown["id"].as_str().ok_or(Refusal::Invalid)?;
        let mut p = library
            .copy_tool(id, shown, &input["parameters"])
            .map_err(Refusal::Tool)?;
        input["toolNumber"] = p
            .as_object_mut()
            .and_then(|t| t.shift_remove("toolNumber"))
            .ok_or(Refusal::Invalid)?;
        input["parameters"] = p;
        validate(&input)?;
        self.check_intent(&input["parameters"])?;
        self.editor.as_mut().unwrap().input = input;
        self.changed(true, None);
        let event = if from_operation {
            Selection::OperationLibraryUse
        } else {
            Selection::LibraryUse
        };
        self.choose(event)
    }

    /// One atomic draft change, without a library Apply or any selection event.
    pub(crate) fn replace_cycle(&mut self, ticket: &Ticket, p: Value, number: u64) -> Result<(), Refusal> {
        let mut input = self.target(ticket)?.clone();
        if p["operation"] != input["parameters"]["operation"]
            || !matches!(
                (p["operation"].as_str(), p["tool"].as_str()),
                (Some("drill"), Some("drill")) | (Some("screwSeat"), Some("vbit" | "flat"))
            )
        {
            return Err(Refusal::Family);
        }
        input["parameters"] = p;
        input["toolNumber"] = json!(number);
        validate(&input)?;
        self.check_intent(&input["parameters"])?;
        self.editor.as_mut().ok_or(Refusal::Missing)?.input = input;
        self.changed(true, None);
        Ok(())
    }

    pub(crate) fn edit_number(&mut self, number: Option<u64>) -> Result<(), Refusal> {
        self.can_open()?;
        let input = self.active().ok_or(Refusal::Missing)?;
        if let Some(n) = number {
            let name = input["name"].as_str().unwrap_or_default().to_owned();
            let coolant = input["coolant"].as_str().map(str::to_owned);
            self.metadata(&name, n, coolant.as_deref())
        } else {
            // Never let an invalid intermediate T retain a cutter approval or preview.
            self.choices.edit(None);
            self.changed(true, None);
            Ok(())
        }
    }

    pub fn apply_preset(
        &mut self,
        ticket: &Ticket,
        library: &Library,
        shown: &PresetPreview,
    ) -> Result<(), Refusal> {
        let input = self.target(ticket)?;
        let changed = shown
            .apply(library, &input["parameters"], false)
            .map_err(Refusal::Tool)?;
        self.change(changed, None)
    }
}
