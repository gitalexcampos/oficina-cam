//! GPU layers used by the native and browser probes.
pub mod annotations;
pub mod background;
#[cfg(feature = "detail-scene")]
pub mod contact;
#[cfg(feature = "detail-scene")]
pub mod detail;
#[cfg(feature = "detail-scene")]
pub mod editor_preview;
pub mod guides;
pub mod machine;
pub mod model;
pub mod paths;
mod planes;
#[cfg(feature = "detail-scene")]
pub mod sim_tool;
#[cfg(feature = "detail-scene")]
pub mod simulation_model;
#[cfg(feature = "detail-scene")]
pub mod simulation_paths;
#[cfg(feature = "detail-scene")]
pub mod stock_gpu;
