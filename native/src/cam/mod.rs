//! Machining calculations independent of graphics, UI and host I/O.
pub mod assembly_region;
pub mod contact_acknowledgment;
pub mod cutting;
#[cfg(feature = "region-playback")]
pub mod detail_seek;
pub mod face;
pub mod face_validation;
#[cfg(feature = "facing-time")]
pub mod facing_time;
pub mod region_grid;
#[cfg(feature = "region-playback")]
pub mod region_playback;
pub mod region_seed;
pub mod segment_clock;
#[cfg(feature = "region-playback")]
pub mod shank_contact;
pub mod whole_grid;
