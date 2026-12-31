//! Machining calculations independent of graphics, UI and host I/O.
pub mod assembly_region;
pub mod cutting;
pub mod face;
pub mod face_validation;
#[cfg(feature = "facing-time")]
pub mod facing_time;
pub mod region_grid;
pub mod region_seed;
#[cfg(feature = "region-playback")]
pub mod region_playback;
pub mod segment_clock;
#[cfg(feature = "region-playback")]
pub mod shank_contact;
