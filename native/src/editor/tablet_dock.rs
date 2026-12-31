//! src/ui/tablet.js:192–220. The drawer is presentation state. Folding
//! never closes the logical inspector, drops its session or changes G54.
use super::layout::{tablet_layout, Preference};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Drawer {
    Folded,
    Project,
    #[default]
    Inspector,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Request {
    ShowProject,
    RestoreInspector,
    FoldProject,
    FoldInspector,
    BeginSelection,
    EndSelection,
}

impl Drawer {
    /// Ignore stale activations after layout changes. The caller decides
    /// whether an inspector exists and owns its independent close command.
    pub fn transition(self, request: Request, inspector: bool) -> Self {
        use Request::*;
        match request {
            ShowProject => Self::Project,
            RestoreInspector if inspector => Self::Inspector,
            FoldProject if self == Self::Project => Self::Folded,
            FoldInspector if self == Self::Inspector => Self::Folded,
            BeginSelection => Self::Folded,
            EndSelection if inspector => Self::Inspector,
            _ => self,
        }
    }

    /// Visible panel widths and remaining horizontal range. In narrow
    /// layouts the panel overlays the viewport instead of shrinking it.
    pub fn columns(self, width: u32, height: u32) -> Columns {
        let overlay = width < 600;
        let screen = f64::from(width);
        let tree = if self != Self::Project {
            0.
        } else if overlay {
            screen.min(328.)
        } else {
            ((screen * 0.46).min(328.) * 64.).floor() / 64.
        };
        let inspector = if self == Self::Inspector {
            f64::from(tablet_layout(true, width, height, Preference::Tablet).editor)
        } else {
            0.
        };
        Columns {
            tree,
            inspector,
            viewport: if overlay {
                [0., screen]
            } else {
                [tree, screen - inspector]
            },
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Columns {
    pub tree: f64,
    pub inspector: f64,
    pub viewport: [f64; 2],
}
