//! Probe inputs are the measured CSS size, orientation and non-editable
//! setup. No pre-projected coordinate or expected output is read here.
use crate::render::guides::Guides;
use oficina_parity::render::guides::{Frame, Rotation, Stock};

// Keep the trigonometric host of the portable projection on each target.
#[cfg(target_arch = "wasm32")]
fn host_trig(angle: f64) -> (f64, f64) {
    use web_sys::js_sys::Math;
    (Math::sin(angle), Math::cos(angle))
}
#[cfg(not(target_arch = "wasm32"))]
fn host_trig(angle: f64) -> (f64, f64) {
    angle.sin_cos()
}

pub struct Setup {
    pub stock: Stock,
    pub viewport: [f64; 2],
    #[cfg(feature = "client")]
    initial: [f64; 3],
    rotation: Rotation,
    zoom: f64,
    pan: [f64; 2],
    extension: f64,
    pub safe: f64,
    pub limits: [f64; 2],
}

impl Setup {
    pub fn read(raw: &[u8]) -> Result<Self, String> {
        if raw.len() != 19 * 8 {
            return Err("invalid scene framing".into());
        }
        let fields: [f64; 19] =
            std::array::from_fn(|i| f64::from_le_bytes(raw[8 * i..][..8].try_into().unwrap()));
        if !fields.iter().copied().all(f64::is_finite) {
            return Err("invalid camera field".into());
        }
        let [width, height, yaw, pitch, roll, pan_x, pan_y, zoom, w, d, z, mx, my, top, margin, extension, safe, lower, upper] =
            fields;
        Ok(Self {
            stock: Stock {
                size: [w, d, z],
                margin: [mx, my],
                top,
                bottom: -z - margin.max(0.),
            },
            viewport: [width, height],
            #[cfg(feature = "client")]
            initial: [yaw, pitch, roll],
            rotation: Rotation::from_angles(yaw, pitch, roll, host_trig),
            pan: [pan_x, pan_y],
            zoom,
            extension,
            safe,
            limits: [lower, upper],
        })
    }

    // src/ui/viewport-layers.js:61–67,84–106 and src/app/app.js:2693–2713.
    // Only the observed XYZ draft with G54 at zero, X+, no leads or fixtures.
    #[cfg(feature = "client")]
    pub fn camera(&self) -> oficina_parity::editor::view_preset::Camera {
        use oficina_parity::editor::{gestures::Projection, view_preset::Camera};
        Camera {
            angles: self.initial,
            projection: Projection {
                zoom: self.zoom,
                pan_x: self.pan[0],
                pan_y: self.pan[1],
            },
        }
    }

    #[cfg(feature = "client")]
    pub fn rotation(&self) -> Rotation {
        self.rotation
    }

    #[cfg(feature = "client")]
    pub fn navigate(&mut self, camera: oficina_parity::editor::view_preset::Camera) {
        let [yaw, pitch, roll] = camera.angles;
        self.rotation = Rotation::from_angles(yaw, pitch, roll, host_trig);
        self.pan = [camera.projection.pan_x, camera.projection.pan_y];
        self.zoom = camera.projection.zoom;
    }

    pub fn frame(&self, diameter: f64) -> Result<Frame, &'static str> {
        let [w, d, _] = self.stock.size;
        let [mx, my] = self.stock.margin;
        // No diameter: no face milling selected, so no cutter around the stock.
        let overrun = if diameter.is_finite() {
            (diameter / 2. + self.extension + 0.01).max(0.)
        } else {
            0.
        };
        let extent = mx.max(my) + overrun;
        let mut points = Vec::new();
        for pair in [
            self.limits,
            [self.stock.bottom, self.safe.max(self.stock.top).max(0.)],
        ] {
            for x in [-extent, w + extent] {
                for y in [-extent, d + extent] {
                    for z in pair {
                        points.push([x, y, z]);
                    }
                }
            }
        }
        let arm = w.max(d) * 0.16;
        points.extend([[0.; 3], [arm, 0., 0.], [0., arm, 0.], [0., 0., arm]]);
        Frame::fit(
            self.stock.size,
            self.viewport,
            self.rotation,
            self.pan,
            self.zoom,
            points,
        )
    }
}

pub struct Projected {
    pub setup: Setup,
    pub lines: Guides,
    pub frame: Frame,
    pub annotate: bool,
    pub annotations: Option<crate::render::annotations::Annotations>,
    pub model: Vec<u8>,
}

impl Projected {
    /// Test output, never passed to the renderer as input.
    pub fn trace(&self) -> Vec<u8> {
        let mut bytes = Vec::new();
        for s in self.lines.grid.iter().chain(&self.lines.edges) {
            for v in s.points.into_iter().flatten() {
                bytes.extend(v.to_le_bytes())
            }
            bytes.extend(s.rgba);
            bytes.extend(s.dash.unwrap_or([0.; 2]).map(|n| n as u8));
        }
        if let Some(scene) = &self.annotations {
            for plane in &scene.planes {
                for value in plane
                    .vertices
                    .into_iter()
                    .flatten()
                    .chain(plane.leader.into_iter().flatten())
                    .chain(plane.label)
                    .chain([plane.advance])
                {
                    bytes.extend(value.to_le_bytes());
                }
                bytes.extend(plane.color);
                bytes.extend(plane.name.bytes());
                bytes.push(0);
            }
            for axis in &scene.axes {
                for value in axis.tip.into_iter().chain(
                    axis.arrow
                        .unwrap_or([[f64::NAN; 2]; 2])
                        .into_iter()
                        .flatten(),
                ) {
                    bytes.extend(value.to_le_bytes());
                }
                bytes.extend(axis.color);
                bytes.extend(axis.name.bytes());
                bytes.push(0);
            }
            for value in scene.origin {
                bytes.extend(value.to_le_bytes())
            }
            bytes.extend(scene.name.bytes());
            bytes.push(0);
        }
        bytes
    }

    pub fn update(
        &mut self,
        diameter: f64,
        draws: &mut [crate::render::paths::PathDraw],
    ) -> Result<(), String> {
        let frame = self.setup.frame(diameter)?;
        self.frame = frame;
        let [x, y] = frame.rows();
        self.lines = Guides::xyz(&self.setup.stock, &frame);
        for d in draws {
            d.row_x = x.map(|v| v as f32);
            d.row_y = y.map(|v| v as f32);
        }
        // src/ui/model-renderer.js:105–117. Fixed orientation, so light,
        // depth, normals and selection stay as stored in the original setup.
        let [w, h] = self.setup.viewport;
        let mut u = x.map(|v| 2. * v / w);
        let mut v = y.map(|v| -2. * v / h);
        u[3] -= 1.;
        v[3] += 1.;
        for (dst, n) in self.model.chunks_exact_mut(4).zip(u.into_iter().chain(v)) {
            dst.copy_from_slice(&(n as f32).to_le_bytes());
        }
        Ok(())
    }
}
