//! Command guards from app.js (startNewOperation, renderProgram, programReady)
//! and desktop/ai-agents.js. A readout never issues a machine command.
#[derive(Default, Debug, Clone, Copy, PartialEq, Eq)]
pub struct Model {
    pub dxf: bool,
    pub assembly: bool,
    pub indexed: bool,
}

pub const FAMILIES: [&str; 18] = [
    "screwSeat",
    "bore",
    "chamfer",
    "tap",
    "thread",
    "scallop",
    "zContour",
    "vcarve",
    "photo",
    "trace",
    "adaptive2d",
    "drill",
    "adaptive3d",
    "contours2d",
    "profile2d",
    "face",
    "rough",
    "parallel",
];

impl Model {
    /// A loaded historical rough operation may be edited, but has no New command.
    /// Photo has its own importer. The caller supplies the operation's resolved inputs.
    pub fn new_operation(self, family: &str) -> bool {
        if self.dxf {
            return matches!(
                family,
                "vcarve"
                    | "trace"
                    | "profile2d"
                    | "chamfer"
                    | "contours2d"
                    | "adaptive2d"
                    | "drill"
                    | "bore"
                    | "thread"
                    | "screwSeat"
                    | "tap"
            );
        }
        match family {
            "vcarve" | "rough" | "photo" => false,
            "trace" => !self.assembly && !self.indexed,
            _ => FAMILIES.contains(&family),
        }
    }
}

#[derive(Debug, PartialEq, Eq, PartialOrd, Ord, Clone, Copy)]
pub enum Access {
    Read,
    Ask,
    Edits,
    Full,
}

pub fn restricted_mode(global: &str, agent: Option<&str>, requested: Option<&str>) -> Access {
    let level = |s: &str| match s {
        "ask" => Access::Ask,
        "edits" => Access::Edits,
        "full" => Access::Full,
        _ => Access::Read,
    };
    let mut cap = level(if global == "edit" { "edits" } else { global });
    for name in [agent, requested]
        .into_iter()
        .flatten()
        .filter(|s| !s.is_empty())
    {
        cap = cap.min(level(name));
    }
    cap
}

/// Supplied only by the host. No request payload may grant access to itself.
/// Scope is a host-approved single action, separate from the AI preference.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Origin {
    Operator,
    Assistant,
    Plugin,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Action {
    Selection,
    Edit,
    Calculate,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Lease {
    pub origin: Origin,
    pub action: Action,
    pub session: u64,
    pub generation: u64,
    pub revision: u64,
    pub expires: u64,
    pub allow_changes: bool,
    pub approved: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Context {
    pub session: u64,
    pub generation: u64,
    pub revision: u64,
    pub now: u64,
    pub active: bool,
    pub pending_edits: bool,
    pub aborted: bool,
    pub mode: Access,
}

impl Lease {
    pub fn permits(&self, action: Action, c: Context) -> bool {
        c.active
            && !c.aborted
            && self.action == action
            && self.session == c.session
            && self.generation == c.generation
            && self.revision == c.revision
            && c.now < self.expires
            && match self.origin {
                Origin::Operator => true,
                Origin::Assistant => {
                    self.allow_changes
                        && !c.pending_edits
                        && (c.mode >= Access::Edits || (c.mode == Access::Ask && self.approved))
                }
                Origin::Plugin => self.allow_changes && self.approved && !c.pending_edits,
            }
    }
}

/// The request is held in the controller. Jobs from a cancelled run or a second
/// instance cannot match, even if tab, ID, parameters and revision are identical.
#[derive(Debug, Clone)]
pub struct Ticket(std::sync::Arc<()>);

impl Ticket {
    pub fn issue() -> Self {
        Self(std::sync::Arc::new(()))
    }

    pub fn matches(&self, other: &Self) -> bool {
        std::sync::Arc::ptr_eq(&self.0, &other.0)
    }
}
