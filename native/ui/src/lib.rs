//! Shared egui components for desktop and Wasm. No file or machine access.
#![forbid(unsafe_code)]
pub mod add_operation;
pub mod generate;
mod spinner;
mod tool_row;
pub use oficina_parity::editor::{
    facing::FacingEditor,
    layout::{tablet_layout, Preference, TabletLayout},
};
pub use tool_row::{tool_row, RowResponse};

#[cfg(feature = "scene")]
pub mod render;
#[cfg(feature="inspector-time")]
pub mod operation_status;
#[cfg(feature="inspector-save")]
pub mod project_save;
