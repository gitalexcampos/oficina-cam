//! Editor decisions and state. No widgets, host storage or GPU resources.
pub mod assembly_region;
#[cfg(feature = "region-playback")]
pub mod detail_player;
pub mod detail_readout;
pub mod diameter;
pub mod draft;
pub mod facing;
pub mod gestures;
pub mod layout;
pub mod operation;
pub mod playback_target;
#[cfg(feature = "region-playback")]
pub mod region_inspector;
pub mod simulation_exit;
pub mod stock_origin;
pub mod timeline_position;
pub mod view_preset;
