//! View buttons from src/app/app.js:2613,3168, independent of stock playback.
//! The caller supplies the resolved work angle in radians and refreshes
//! fixture extents on Fit before projecting. Angles never change NC or G54.
use super::gestures::Projection;

#[derive(Debug, PartialEq, Eq, Clone, Copy)]
pub enum Preset {
    Isometric,
    Top,
    Side,
    Fit,
}

/// A transient camera value. On a region switch the projection belongs to
/// the active view, while the orientation is shared across the switch.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Camera {
    pub angles: [f64; 3],
    pub projection: Projection,
}

impl Camera {
    pub fn apply(self, action: Preset, work_axis_angle: f64) -> Self {
        let angles = match action {
            Preset::Isometric => [-0.65 - work_axis_angle, 0.8, 0.],
            Preset::Top => [-work_axis_angle, std::f64::consts::FRAC_PI_2, 0.],
            Preset::Side => [-work_axis_angle, 0., 0.],
            Preset::Fit => {
                return Self {
                    projection: Projection {
                        zoom: 1.,
                        pan_x: 0.,
                        pan_y: 0.,
                    },
                    ..self
                }
            }
        };
        Self { angles, ..self }
    }
}
