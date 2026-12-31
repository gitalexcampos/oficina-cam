//! XYZ work origin from src/cam/engine.js:225–239 and geometry/stock.js.
//! Parameters are already typed by the host. No change to the physical
//! stock, work offset register, trajectory or approval of NC output.
use std::fmt;

type Point = [f64; 3];

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Plane {
    Top,
    Bottom,
}

impl Plane {
    pub fn reference(self) -> &'static str {
        match self {
            Self::Top => "stock-top",
            Self::Bottom => "stock-bottom",
        }
    }
}

#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Parameters<'a> {
    pub origin_ref: Option<&'a str>,
    pub origin_point: Option<f64>,
    pub origin_z: Option<&'a str>,
    pub origin_axis: Option<&'a str>,
    pub origin_x: Option<f64>,
    pub origin_y: Option<f64>,
    pub origin_z_value: Option<f64>,
    pub margin: Option<f64>,
    pub margin_x: Option<f64>,
    pub margin_y: Option<f64>,
    pub top: Option<f64>,
    pub bottom_margin: Option<f64>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum OriginError {
    Selection,
    Coordinates,
    Axis,
}

impl fmt::Display for OriginError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(match self {
            Self::Selection => "Seleção do ponto zero inválida.",
            Self::Coordinates => {
                "Coordenadas do zero devem ser finitas e estar entre -100000 e 100000 mm."
            }
            Self::Axis => "Orientação dos eixos do zero inválida.",
        })
    }
}
impl std::error::Error for OriginError {}

#[derive(Clone, Debug, PartialEq)]
pub struct Origin {
    pub position: Point,
    pub axes: [Point; 3],
    pub axis_x: &'static str,
    pub xy_label: String,
    pub z_label: &'static str,
    pub axis_label: String,
}

impl Origin {
    pub fn to_work(&self, point: Point) -> Point {
        let delta: Point = std::array::from_fn(|i| point[i] - self.position[i]);
        self.axes
            .map(|axis| (0..3).fold(0., |a, i| a + axis[i] * delta[i]))
    }

    pub fn from_work(&self, point: Point) -> Point {
        std::array::from_fn(|i| {
            self.position[i] + (0..3).fold(0., |a, j| a + point[j] * self.axes[j][i])
        })
    }
}

// Also used to project the block picker's nine points per plane.
pub(crate) fn grid_xy([w, d, _]: Point, [mx, my]: [f64; 2], point: u8) -> [f64; 2] {
    [
        -mx + (w + 2. * mx) * f64::from(point % 3) / 2.,
        -my + (d + 2. * my) * f64::from(point / 3) / 2.,
    ]
}

pub fn resolve_origin(size: Point, p: &Parameters<'_>) -> Result<Origin, OriginError> {
    let reference = p.origin_ref.unwrap_or("model");
    let point = p.origin_point.unwrap_or(0.);
    let z_mode = p.origin_z.unwrap_or("model-top");
    if !matches!(reference, "model" | "stock" | "custom")
        || point.fract() != 0.
        || !(0.0..=8.0).contains(&point)
        || !matches!(
            z_mode,
            "model-top" | "stock-top" | "bottom" | "stock-bottom" | "custom"
        )
    {
        return Err(OriginError::Selection);
    }
    let point = point as u8;
    let coordinate = |value: Option<f64>| value.ok_or(OriginError::Coordinates);
    let ([x, y], xy_label) = if reference == "custom" {
        (
            [coordinate(p.origin_x)?, coordinate(p.origin_y)?],
            String::from("XY personalizado"),
        )
    } else {
        let (name, margin) = if reference == "stock" {
            (
                "Bloco",
                [
                    p.margin_x.or(p.margin).unwrap_or(0.),
                    p.margin_y.or(p.margin).unwrap_or(0.),
                ],
            )
        } else {
            ("Modelo", [0.; 2])
        };
        let names = ["mínimo", "centro", "máximo"];
        let label = format!(
            "{name} · X {} / Y {}",
            names[usize::from(point % 3)],
            names[usize::from(point / 3)]
        );
        (grid_xy(size, margin, point), label)
    };
    let extra = p.bottom_margin.unwrap_or(0.);
    let (z, z_label) = match z_mode {
        "model-top" => (0., "Topo do modelo"),
        "stock-top" => (coordinate(p.top)?, "Topo do bloco"),
        "bottom" if extra > 0. => (-size[2], "Base do modelo STL"),
        "bottom" => (-size[2], "Base do modelo/bloco"),
        "stock-bottom" => (-size[2] - extra, "Base do bloco"),
        "custom" => (coordinate(p.origin_z_value)?, "Z personalizado"),
        _ => return Err(OriginError::Selection),
    };
    let position = [x, y, z];
    if !position.iter().all(|v| v.abs() <= 100_000.) {
        return Err(OriginError::Coordinates);
    }
    let (axis_x, u, v, y_direction) = match p.origin_axis.unwrap_or("x+") {
        "x+" => ("x+", [1., 0., 0.], [0., 1., 0.], "Y+"),
        "y+" => ("y+", [0., 1., 0.], [-1., 0., 0.], "X-"),
        "x-" => ("x-", [-1., 0., 0.], [0., -1., 0.], "Y-"),
        "y-" => ("y-", [0., -1., 0.], [1., 0., 0.], "X+"),
        _ => return Err(OriginError::Axis),
    };
    let axis_label = format!(
        "X+ → {} da peça / Y+ → {y_direction} da peça / Z+ para cima",
        axis_x.to_ascii_uppercase()
    );
    Ok(Origin {
        position,
        axes: [u, v, [0., 0., 1.]],
        axis_x,
        xy_label,
        z_label,
        axis_label,
    })
}
