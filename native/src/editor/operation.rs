//! src/ui/operation-state.js:7–17. Describes a badge, not a release decision.
//! The caller supplies the existing approval check for its exact sequence.

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum OperationState {
    Calculating,
    Collision,
    Review,
    Dirty,
    Error,
    Stale,
    Pending,
    Ready,
}

impl OperationState {
    pub fn key(self) -> &'static str {
        match self {
            Self::Calculating => "calculating",
            Self::Collision => "collision",
            Self::Review => "review",
            Self::Dirty => "dirty",
            Self::Error => "error",
            Self::Stale => "stale",
            Self::Pending => "pending",
            Self::Ready => "ready",
        }
    }
}

#[derive(Clone, Copy, Debug, Default)]
pub struct OperationFacts<'a> {
    pub running: bool,
    pub collision_blocked: bool,
    pub needs_area_review: bool,
    pub reviewing: bool,
    pub edited: bool,
    pub has_paths: bool,
    pub stale_reason: Option<&'a str>,
    pub calculation_failure: Option<&'a str>,
}

pub fn operation_state(
    facts: &OperationFacts<'_>,
    approved: impl FnOnce() -> bool,
) -> OperationState {
    use OperationState::*;
    if facts.running {
        return Calculating;
    }
    if facts.collision_blocked {
        return Collision;
    }
    if facts.needs_area_review || facts.reviewing {
        return Review;
    }
    if facts.edited {
        return Dirty;
    }
    if !facts.has_paths {
        let reason = facts.stale_reason.filter(|s| !s.is_empty());
        if reason.is_some() && facts.calculation_failure == reason {
            return Error;
        }
        return if reason.is_some() { Stale } else { Pending };
    }
    if approved() {
        Ready
    } else {
        Stale
    }
}
