//! XYZ viewport geometry. Units stay in model coordinates until projection.
//! This module does not determine stock for machining or authorize a program.
pub type Point = [f64; 3];
pub type Line = [Point; 2];

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Stock {
    pub size: Point,
    pub margin: [f64; 2],
    pub top: f64,
    /// World Z of the bottom, not a margin.
    pub bottom: f64,
}
impl Stock {
    pub fn corners(&self, region: Option<[f64; 4]>) -> [[f64; 2]; 4] {
        let [w, d, _] = self.size;
        let [mx, my] = self.margin;
        let [x0, x1, y0, y1] = region.unwrap_or([-mx, w + mx, -my, d + my]);
        [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
    }

    /// src/ui/viewport-layers.js:5–24. Each pair starts a fresh path.
    pub fn grid(&self) -> [Line; 42] {
        let [w, d, z] = self.size;
        let span = w.max(d) * 1.8;
        std::array::from_fn(|i| {
            let k = (i / 2) as f64 - 10.;
            let t = k * span / 20.;
            let x = w / 2.;
            let y = d / 2.;
            let r = span / 2.;
            if i % 2 == 0 {
                [[x + t, y - r, -z], [x + t, y + r, -z]]
            } else {
                [[x - r, y + t, -z], [x + r, y + t, -z]]
            }
        })
    }

    pub fn edges(&self, region: Option<[f64; 4]>) -> [Line; 12] {
        let corners = self.corners(region);
        let [top, bottom] = [self.top, self.bottom];
        std::array::from_fn(|i| {
            let [x, y] = corners[i / 3];
            let [u, v] = corners[(i / 3 + 1) % 4];
            match i % 3 {
                0 => [[x, y, top], [u, v, top]],
                1 => [[x, y, bottom], [u, v, bottom]],
                _ => [[x, y, bottom], [x, y, top]],
            }
        })
    }
}

/// src/ui/view-cube.js:2. Screen Y increases downward.
#[derive(Clone, Copy)]
pub struct Rotation {
    angles: [(f64, f64); 3],
}

impl Rotation {
    /// The browser uses the host Math functions of the original canvas.
    /// Supplying the same trigonometry keeps the projection itself shared.
    pub fn from_angles(yaw: f64, pitch: f64, roll: f64, trig: fn(f64) -> (f64, f64)) -> Self {
        Self {
            angles: [yaw, pitch, roll].map(trig),
        }
    }

    pub fn direction(self, [x, y, z]: Point) -> Point {
        let [(sy, cy), (sp, cp), (sr, cr)] = self.angles;
        let a = x * cy - y * sy;
        let b = x * sy + y * cy;
        let v = -b * sp - z * cp;
        [a * cr - v * sr, a * sr + v * cr, -b * cp + z * sp]
    }
}

/// The stock-origin picker reserves more vertical space and lifts the
/// drawing. This choice is independent of the work origin and stock.
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Framing {
    Standard,
    StockOrigin,
    Machine,
}

#[derive(Clone, Copy)]
pub struct Frame {
    rotation: Rotation,
    center: [f64; 2],
    mid: [f64; 2],
    scale: f64,
    viewport: [f64; 2],
    pan: [f64; 2],
    framing: Framing,
}

impl Frame {
    // The camera bridge reads the same fitted frame as the viewport.
    pub(crate) fn center(&self) -> Point {
        [self.center[0], self.center[1], 0.]
    }

    pub(crate) fn midpoint(&self) -> [f64; 2] {
        self.mid
    }

    pub(crate) fn scale(&self) -> f64 {
        self.scale
    }

    pub(crate) fn viewport(&self) -> [f64; 2] {
        self.viewport
    }

    pub(crate) fn rotation(&self) -> Rotation {
        self.rotation
    }

    /// src/app/app.js:2693–2713. Standard XYZ allocation.
    /// The caller supplies the observed bounds, including visible limits.
    /// Keep CSS fractions even when the device allocation is rounded.
    pub fn fit(
        size: Point,
        viewport: [f64; 2],
        rotation: Rotation,
        pan: [f64; 2],
        zoom: f64,
        bounds: impl IntoIterator<Item = Point>,
    ) -> Result<Self, &'static str> {
        Self::fit_for(
            size,
            viewport,
            rotation,
            pan,
            zoom,
            bounds,
            Framing::Standard,
        )
    }

    /// Caller supplies the viewport after responding to layout changes.
    /// The fixed-assembly picker has no machine/cylinder view.
    pub fn fit_for(
        size: Point,
        viewport: [f64; 2],
        rotation: Rotation,
        pan: [f64; 2],
        zoom: f64,
        bounds: impl IntoIterator<Item = Point>,
        framing: Framing,
    ) -> Result<Self, &'static str> {
        let [width, height] = viewport;
        let padding_y = match framing {
            Framing::Standard => 65.,
            Framing::StockOrigin => 125.,
            Framing::Machine => 140.,
        };
        let center = [size[0] / 2., size[1] / 2.];
        let mut lo = [f64::INFINITY; 2];
        let mut hi = [f64::NEG_INFINITY; 2];
        for [x, y, z] in bounds {
            let q = rotation.direction([x - center[0], y - center[1], z]);
            for i in 0..2 {
                if !q[i].is_finite() {
                    return Err("invalid camera bound");
                }
                lo[i] = lo[i].min(q[i]);
                hi[i] = hi[i].max(q[i]);
            }
        }
        let span = |i: usize| if hi[i] == lo[i] { 1. } else { hi[i] - lo[i] };
        let scale = ((width - 80.) / span(0)).min((height - padding_y) / span(1)) * zoom;
        let mid = std::array::from_fn(|i| (lo[i] + hi[i]) / 2.);
        if !scale.is_finite() || scale <= 0. || !mid.into_iter().chain(pan).all(f64::is_finite) {
            return Err("invalid XYZ camera");
        }
        Ok(Self {
            rotation,
            center,
            mid,
            scale,
            viewport,
            pan,
            framing,
        })
    }

    pub fn project(&self, [x, y, z]: Point) -> Point {
        let [a, b, c] = self
            .rotation
            .direction([x - self.center[0], y - self.center[1], z]);
        let y = self.viewport[1] / 2. + self.pan[1];
        let y = match self.framing {
            Framing::Standard => y,
            Framing::StockOrigin => y - 10.,
            Framing::Machine => y - 55.,
        };
        [
            self.viewport[0] / 2. + self.pan[0] + (a - self.mid[0]) * self.scale,
            y + (b - self.mid[1]) * self.scale,
            c,
        ]
    }

    pub fn rows(&self) -> [[f64; 4]; 2] {
        let o = self.project([0.; 3]);
        std::array::from_fn(|i| {
            std::array::from_fn(|j| {
                if j == 3 {
                    return o[i];
                }
                let mut q = [0.; 3];
                q[j] = 1.;
                self.project(q)[i] - o[i]
            })
        })
    }
}
