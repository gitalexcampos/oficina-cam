//! Bounded input journal from desktop/agent-chat-undo.js. F1 provides the
//! state contract only. The F10 host owns turn boundaries and file handles.
use super::*;
use std::collections::VecDeque;

#[derive(Debug, PartialEq, Eq)]
pub enum UndoError {
    Expired,
    Busy,
    Tab,
    Changed,
}
#[derive(Default)]
pub struct Journal(VecDeque<Record>);

struct Record {
    owner: Ticket,
    key: Ticket,
    chat: u64,
    revision: u64,
    inputs: Vec<Value>,
    editor: Option<(Value, Option<Value>, DraftChanges)>,
    shelf: Shelf,
    choices: PlungeChoices,
    next: u64,
    highlight: Option<u64>,
    previous: Option<Ticket>,
}

impl Journal {
    /// Use once per authorized turn. Only an actual change creates an undo entry.
    pub fn record<T, R>(
        &mut self,
        program: &mut Program<T>,
        chat: u64,
        apply: impl FnOnce(&mut Program<T>) -> R,
    ) -> (R, Option<Ticket>) {
        let before = program.changes.revision;
        let previous =
            self.0.iter().rev().find(|r| {
                r.chat == chat && r.owner.matches(&program.session) && r.revision == before
            });
        let mut record = Record {
            owner: program.session.clone(),
            key: Ticket::issue(),
            chat,
            revision: before,
            inputs: program.ordered().cloned().collect(),
            editor: program
                .editor
                .as_ref()
                .map(|e| (e.input.clone(), e.baseline.clone(), e.changes.clone())),
            shelf: program.shelf.clone(),
            choices: program.choices.clone(),
            next: program.next_id,
            highlight: program.highlight,
            previous: previous.map(|p| p.key.clone()),
        };
        let result = apply(program);
        if before == program.changes.revision {
            return (result, None);
        }
        record.revision = program.changes.revision;
        let key = record.key.clone();
        self.0.push_back(record);
        if self.0.len() > 8 {
            self.0.pop_front();
        }
        (result, Some(key))
    }

    pub fn restore<T>(
        &mut self,
        program: &mut Program<T>,
        key: &Ticket,
        turn_busy: bool,
    ) -> Result<(), UndoError> {
        let index = self
            .0
            .iter()
            .position(|r| r.key.matches(key))
            .ok_or(UndoError::Expired)?;
        let r = &self.0[index];
        if turn_busy {
            return Err(UndoError::Busy);
        }
        if !r.owner.matches(&program.session) || program.guards.inactive {
            return Err(UndoError::Tab);
        }
        if r.revision != program.changes.revision {
            return Err(UndoError::Changed);
        }
        if program.idle().is_err() || r.revision + 1 >= (1 << 53) {
            return Err(UndoError::Busy);
        }
        let r = self.0.remove(index).unwrap();
        program.rows = r.inputs.into_iter().map(Row::new).collect();
        program.editor = r.editor.map(|(input, baseline, changes)| Editor {
            key: Ticket::issue(),
            input,
            baseline,
            preview: None,
            changes,
            collision: false,
        });
        program.next_id = r.next;
        program.highlight = r.highlight;
        program.choices = r.choices;
        program.shelf = r.shelf;
        program.changes.mark();
        program.simulation_epoch += 1;
        program.autosave_paused = true;
        if let Some(key) = r.previous {
            if let Some(previous) = self.0.iter_mut().find(|r| r.key.matches(&key)) {
                previous.revision = program.changes.revision;
            }
        }
        Ok(())
    }
}
