//! Shared egui components for desktop and Wasm. No file or machine access.
#![forbid(unsafe_code)]
pub mod add_operation;
#[cfg(feature = "client")]
pub mod app;
#[cfg(feature = "inspector-scene")]
pub mod framing;
pub mod generate;
pub mod host_fonts;
pub mod localization;
#[cfg(feature = "detail-scene")]
pub mod navigation;
#[cfg(feature = "client")]
pub mod operation_editor;
#[cfg(feature = "client")]
pub mod placement;
#[cfg(feature = "client")]
pub mod shell;
pub mod space_mouse;
mod spinner;
mod tool_row;
#[cfg(feature = "inspector-project")]
pub mod workspace;
pub use oficina_parity::editor::{
    facing::FacingEditor,
    layout::{tablet_layout, Preference, TabletLayout},
};
pub use tool_row::{tool_row, RowResponse};

#[cfg(feature = "detail-scene")]
pub mod legend;
#[cfg(any(feature = "inspector-time", feature = "detail-scene"))]
pub mod operation_status;
#[cfg(feature = "detail-scene")]
mod panel_scroll;
#[cfg(feature = "inspector-reopen")]
pub mod project_reopen;
#[cfg(feature = "inspector-save")]
pub mod project_save;
#[cfg(feature = "detail-scene")]
pub mod region_fields;
#[cfg(feature = "scene")]
pub mod render;
#[cfg(feature = "inspector-save")]
pub mod save_flow;
#[cfg(feature = "detail-scene")]
pub mod safety_message;
#[cfg(feature = "detail-scene")]
pub mod simulation_command;
#[cfg(feature = "detail-scene")]
pub mod simulation_inspector;
#[cfg(feature = "detail-scene")]
pub mod stock_picker;
#[cfg(any(feature = "detail-scene", feature = "inspector-save"))]
pub mod tablet_dock;
#[cfg(feature = "detail-scene")]
pub mod tablet_tree;
#[cfg(all(test, target_os = "windows"))]
mod test_fonts;
#[cfg(feature = "detail-scene")]
pub mod timeline;
#[cfg(feature = "detail-scene")]
pub mod view_buttons;
#[cfg(feature = "detail-scene")]
pub mod view_cube;
