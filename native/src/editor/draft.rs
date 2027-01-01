//! Revision ownership from src/ui/operation-draft-state.js:10-37.
//! The host compares the active editor with its opening snapshot. A failed
//! comparison is a change. Switching editors creates a new tracker.

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct ProjectChanges {
    pub revision: u64,
    pub dirty: bool,
}

impl ProjectChanges {
    pub fn mark(&mut self) {
        self.revision += 1;
        self.dirty = true;
    }
}

#[derive(Clone, Debug, Default)]
pub struct DraftChanges {
    own_revision: Option<u64>,
    was_dirty: bool,
    calculating: bool,
}

impl DraftChanges {
    /// Returning to the opening values only clears our own unsaved changes.
    pub fn change(&mut self, matches_opening: bool, project: &mut ProjectChanges) -> bool {
        let pending = self.calculating || !matches_opening;
        if pending || self.own_revision.is_some() {
            let original = if self.own_revision == Some(project.revision) {
                self.was_dirty
            } else {
                project.dirty
            };
            project.mark();
            if pending {
                self.was_dirty = original;
                self.own_revision = Some(project.revision);
            } else {
                project.dirty = original;
                self.own_revision = None;
            }
        }
        pending
    }

    pub fn calculate(&mut self, project: &mut ProjectChanges) {
        self.calculating = true;
        self.change(false, project);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn returning_to_the_opening_snapshot_preserves_another_edit() {
        for already_dirty in [false, true] {
            for outside_change in [false, true] {
                let mut project = ProjectChanges {
                    revision: 7,
                    dirty: already_dirty,
                };
                let mut draft = DraftChanges::default();
                assert!(!draft.change(true, &mut project));
                assert_eq!(project.revision, 7);
                assert!(draft.change(false, &mut project));
                if outside_change {
                    project.mark();
                }
                assert!(draft.change(false, &mut project));
                assert!(!draft.change(true, &mut project));
                assert_eq!(project.dirty, already_dirty || outside_change);
                assert_eq!(project.revision, 10 + u64::from(outside_change));
                assert!(!draft.change(true, &mut project));
                assert_eq!(project.revision, 10 + u64::from(outside_change));
            }
        }
    }

    #[test]
    fn calculation_keeps_the_draft_pending_until_a_new_editor_opens() {
        let mut project = ProjectChanges::default();
        let mut draft = DraftChanges::default();
        draft.calculate(&mut project);
        assert!(draft.change(true, &mut project));
        assert_eq!(
            project,
            ProjectChanges {
                revision: 2,
                dirty: true
            }
        );
        assert!(!DraftChanges::default().change(true, &mut project));
        assert!(project.dirty);
    }
}
