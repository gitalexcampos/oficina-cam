//! Reference-matched, platform-independent calculations and editor state.
//! No project store, background work, machine connection or output authority.
#![forbid(unsafe_code)]
pub mod cam;
pub mod editor;
pub mod length;
pub mod render;

#[cfg(feature = "rust-xy")]
pub use oficina_cam_core::{drawing_topology, MeshSections, SweepReader};

#[cfg(feature = "kernels")]
pub use oficina_cam_core::kernels;
