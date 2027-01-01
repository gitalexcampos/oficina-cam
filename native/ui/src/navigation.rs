//! Shared controls for a standalone XYZ view. No driver, connection or model writes.
//! The host supplies the current visible bounds and checks device identity and focus.
use crate::{
    localization::Language,
    view_buttons::{self, Buttons},
};
use oficina_parity::{
    editor::{
        space_mouse::{Change, Scene, SpaceMouseCamera},
        view_preset::Camera,
    },
    render::guides::{Frame, Point, Rotation},
};

type Checked<T> = Result<T, &'static str>;

/// App.js canNavigate and the visibility/focus conditions of spacemouse.js.
/// A host may forward events only from its current ready client.
#[derive(Default, Clone, Copy)]
pub struct Focus {
    pub current: bool,
    pub ready: bool,
    pub focused: bool,
    pub document_focused: bool,
    pub hidden: bool,
    pub writing: bool,
    pub startup: bool,
    pub project_busy: bool,
    pub picking_area: bool,
    pub picking_tabs: bool,
    pub picking_zero: bool,
    pub dialog: bool,
}

impl Focus {
    pub fn available(&self) -> bool {
        self.current
            && self.ready
            && self.focused
            && self.document_focused
            && !(self.hidden
                || self.writing
                || self.startup
                || self.project_busy
                || self.picking_area
                || self.picking_tabs
                || self.picking_zero
                || self.dialog)
    }
}

#[derive(Clone, Copy)]
pub struct Viewport<'a> {
    pub size: Point,
    pub bounds: &'a [Point],
    pub pixels: [f64; 2],
    pub trig: fn(f64) -> (f64, f64),
}

impl Viewport<'_> {
    fn frame(self, view: Camera) -> Checked<Frame> {
        let [yaw, pitch, roll] = view.angles;
        let p = view.projection;
        Frame::fit(
            self.size,
            self.pixels,
            Rotation::from_angles(yaw, pitch, roll, self.trig),
            [p.pan_x, p.pan_y],
            p.zoom,
            self.bounds.iter().copied(),
        )
    }
}

pub struct Navigation {
    pub view: Camera,
    bridge: SpaceMouseCamera,
}

impl Navigation {
    pub fn new(view: Camera) -> Self {
        Self {
            view,
            bridge: SpaceMouseCamera::default(),
        }
    }

    pub fn scene(&self, viewport: Viewport<'_>) -> Checked<Scene> {
        let [w, d, z] = viewport.size;
        Ok(Scene {
            view: self.view,
            frame: viewport.frame(self.view)?,
            model: [0., 0., -z, w, d, 0.],
        })
    }

    pub fn matrix(&self, scene: &Scene) -> Checked<[f64; 16]> {
        self.bridge.matrix(scene)
    }

    pub fn pivot(&self, scene: &Scene) -> Point {
        self.bridge.pivot(scene)
    }

    pub fn set_pivot(&mut self, value: &[f64], focus: Focus) {
        if focus.available() {
            self.bridge.set_pivot(value);
        }
    }

    pub fn reset(&mut self) {
        self.bridge.reset();
    }

    /// Some means redraw the view and notify the project once, even on a
    /// self round trip. Intermediate fits are frame-only, never presentations.
    pub fn device(
        &mut self,
        viewport: Viewport<'_>,
        focus: Focus,
        change: Change<'_>,
    ) -> Checked<Option<u32>> {
        if !focus.available() {
            return Ok(None);
        }
        let mut scene = self.scene(viewport)?;
        let mut draws = 0;
        let changed = self
            .bridge
            .update(&mut scene, change, viewport.trig, |view| {
                draws += 1;
                viewport.frame(view)
            })?;
        if changed {
            self.view = scene.view;
            Ok(Some(draws))
        } else {
            Ok(None)
        }
    }

    /// The toolbar Fit preserves the device pivot, unlike a device Fit.
    /// The caller handles any fixture fit before recomputing the scene.
    pub fn buttons(
        &mut self,
        ui: &mut egui::Ui,
        rect: egui::Rect,
        tablet: bool,
        lang: Language,
        work_axis_angle: f64,
    ) -> Buttons {
        let buttons = view_buttons::show_localized(ui, rect, tablet, lang);
        if let Some(action) = buttons.action {
            self.view = self.view.apply(action, work_axis_angle);
            ui.ctx().request_repaint();
        }
        buttons
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use oficina_parity::editor::gestures::Projection;

    #[test]
    fn current_visible_view_without_editors_or_selection() {
        let open = Focus {
            current: true,
            ready: true,
            focused: true,
            document_focused: true,
            ..Default::default()
        };
        let view = Camera {
            angles: [0.; 3],
            projection: Projection {
                zoom: 2.,
                pan_x: 1.,
                pan_y: 3.,
            },
        };
        let mut controls = Navigation::new(view);
        let viewport = Viewport {
            size: [8.; 3],
            bounds: &[[0.; 3], [8., 8., -8.]],
            pixels: [860., 570.],
            trig: f64::sin_cos,
        };
        let scene = controls.scene(viewport).unwrap();
        let pivot = controls.pivot(&scene);
        for blocked in [
            Focus {
                current: false,
                ..open
            },
            Focus {
                ready: false,
                ..open
            },
            Focus {
                focused: false,
                ..open
            },
            Focus {
                document_focused: false,
                ..open
            },
            Focus {
                hidden: true,
                ..open
            },
            Focus {
                writing: true,
                ..open
            },
            Focus {
                startup: true,
                ..open
            },
            Focus {
                project_busy: true,
                ..open
            },
            Focus {
                picking_area: true,
                ..open
            },
            Focus {
                picking_tabs: true,
                ..open
            },
            Focus {
                picking_zero: true,
                ..open
            },
            Focus {
                dialog: true,
                ..open
            },
        ] {
            assert_eq!(controls.device(viewport, blocked, Change::Fit), Ok(None));
            controls.set_pivot(&[0.; 3], blocked);
            assert_eq!(controls.pivot(&scene), pivot);
            assert_eq!(controls.view, view);
        }
        assert_eq!(controls.device(viewport, open, Change::Fit), Ok(Some(1)));
        assert_eq!(controls.view.projection.zoom, 1.);
    }
}
