//! XYZ millimetres from the trusted initial project. The scene camera,
//! projection, path and persisted project are never modified here.
use super::{Error, Example};

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Dimensions {
    pub model: [f64; 3],
    pub stock: [f64; 3],
}

impl Dimensions {
    // src/app/app.js updateRotationUI, non-rotary XYZ branch.
    fn from_setup(model: [f64; 3], [mx, my, top, bottom]: [f64; 4]) -> Self {
        let [x, y, z] = model;
        Self {
            model,
            stock: [x + 2. * mx, y + 2. * my, z + top + bottom],
        }
    }
}

impl Example {
    pub fn xyz_dimensions(&self) -> Result<Dimensions, Error> {
        let size = &self.0["model"]["size"];
        let config = &self.0["setup"];
        let required = |n: &serde_json::Value| n.as_f64().ok_or(Error::InvalidDocument);
        Ok(Dimensions::from_setup(
            [
                required(&size[0])?,
                required(&size[1])?,
                required(&size[2])?,
            ],
            [
                required(&config["marginX"])?,
                required(&config["marginY"])?,
                required(&config["top"])?,
                required(&config["bottomMargin"])?,
            ],
        ))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    // tests/auto/core/setup-session.test.mjs:270–275,365–370.
    // These inputs are already oriented. Rotation and draft handling are separate.
    #[test]
    fn stock_includes_both_margins() {
        let d = Dimensions::from_setup([12., 10., 4.], [3., 4., 1., 2.]);
        assert_eq!(d.model, [12., 10., 4.]);
        assert_eq!(d.stock, [18., 18., 7.]);
    }
    #[test]
    fn after_rotation() {
        let d = Dimensions::from_setup([10., 12., 4.], [1., 2., 0., 0.]);
        assert_eq!(d.model, [10., 12., 4.]);
        assert_eq!(d.stock, [12., 16., 4.]);
    }
}
