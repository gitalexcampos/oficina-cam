//! app.js:2612,2624–2631 and ui/workspace.js:290–301,575.
//! An Escape reaching the document cancels the picker first. Closing the
//! inspector is conditional and does not invalidate the calculated result.
use super::view_preset::Camera;

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SavedView {
    pub camera: Camera,
    pub limits: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum FocusRequest {
    SimulationButton,
    OriginButton,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Restore {
    pub view: SavedView,
    pub paths: bool,
    pub simulation_paths: bool,
    pub focus: FocusRequest,
}

/// The host checks event propagation and dialog visibility before asking
/// whether the current operation permits navigation. Never bypass that guard.
pub struct Inspector {
    pub visible: bool,
    pub modal_open: bool,
    pub pack_dialog_open: bool,
    pub return_button_visible: bool,
}

impl SavedView {
    /// After picker cancellation, retain both the view and player on refusal.
    /// The host releases only the simulation on success, never the result.
    pub fn close_on_escape(
        saved: &mut Option<Self>,
        inspector: Inspector,
        prevented: bool,
        can_leave: impl FnOnce() -> bool,
    ) -> Option<Restore> {
        if saved.is_none()
            || prevented
            || inspector.modal_open
            || inspector.pack_dialog_open
            || !inspector.visible
            || !can_leave()
        {
            return None;
        }
        Some(Restore {
            view: saved.take()?,
            paths: true,
            simulation_paths: false,
            focus: if inspector.return_button_visible {
                FocusRequest::SimulationButton
            } else {
                FocusRequest::OriginButton
            },
        })
    }
}
