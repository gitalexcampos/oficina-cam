//! Host-independent callbacks for the standalone editor viewport.
use super::{Checked, Navigation, Viewport};
use oficina_parity::editor::space_mouse::{
    automatic::Controller,
    data,
    session::{Id, Preflight},
    Change,
};

/// A connection requires fresh, complete readings, never the getter cache.
pub struct DeviceFrame {
    matrix: [f64; 16],
    view: [f64; 6],
    model: [f64; 6],
}
impl DeviceFrame {
    pub fn preflight(&self) -> Preflight<'_> {
        Preflight {
            matrix: &self.matrix,
            view: &self.view,
            model: &self.model,
        }
    }
}
impl Navigation {
    pub fn device_frame(&self, viewport: Viewport<'_>) -> Checked<DeviceFrame> {
        let scene = self.scene(viewport)?;
        Ok(DeviceFrame {
            matrix: self.matrix(&scene)?,
            view: scene.extents()?,
            model: scene.model,
        })
    }

    pub fn device_input(
        &mut self,
        viewport: Viewport<'_>,
        controller: &Controller,
        id: &Id,
        change: Change<'_>,
    ) -> Checked<Option<u32>> {
        let focus = controller.gate(id);
        if !focus.available() {
            return Ok(None);
        }
        match &change {
            Change::Matrix(m) if !data::matrix(m) => return Ok(None),
            Change::Extents(v) if !data::bounds(v, true) => return Ok(None),
            _ => (),
        }
        self.device(viewport, focus, change)
    }

    pub fn device_pivot(&mut self, controller: &Controller, id: &Id, value: &[f64]) {
        if data::vector(value) {
            self.set_pivot(value, controller.gate(id));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use oficina_parity::editor::{
        gestures::Projection,
        space_mouse::{
            automatic::Action,
            session::{Callback, Effect, Focus, Session},
        },
        view_preset::Camera,
    };
    #[test]
    fn connected_camera_keeps_its_own_limits_and_discards_late_input() {
        let focus = Focus {
            document_focused: true,
            ..Default::default()
        };
        let mut c = Controller::new(Session::new(true, 15000., focus), true, None);
        let mut nav = Navigation::new(Camera {
            angles: [0.; 3],
            projection: Projection {
                zoom: 2.,
                pan_x: 3.,
                pan_y: 4.,
            },
        });
        let vp = Viewport {
            size: [8.; 3],
            bounds: &[[0.; 3], [8., 8., -8.]],
            pixels: [860., 570.],
            trig: f64::sin_cos,
        };
        let frame = nav.device_frame(vp).unwrap();
        let connect = |c: &mut Controller| {
            c.connect(frame.preflight());
            let id = c
                .actions()
                .into_iter()
                .find_map(|a| match a {
                    Action::Driver(Effect::Connect(id, _)) => Some(id),
                    _ => None,
                })
                .unwrap();
            c.callback(&id, Callback::Opened);
            id
        };
        let id = connect(&mut c);
        assert_eq!(nav.device_input(vp, &c, &id, Change::Fit), Ok(None));
        c.callback(&id, Callback::Created);
        let scene = nav.scene(vp).unwrap();
        let initial = nav.pivot(&scene);
        let p = [2., 3., 4.];
        nav.device_pivot(&c, &id, &p);
        assert_eq!(nav.pivot(&scene), p);
        let mut skew = data::IDENTITY;
        skew[4] = 0.004;
        assert!(data::matrix(&skew));
        assert_eq!(
            nav.device_input(vp, &c, &id, Change::Matrix(&skew)),
            Ok(None)
        );
        assert_eq!(
            nav.device_input(vp, &c, &id, Change::Extents(&[0.; 6])),
            Ok(None)
        );
        let before = nav.view;
        c.refresh(
            Focus {
                dialog: true,
                ..focus
            },
            None,
        );
        assert_eq!(nav.device_input(vp, &c, &id, Change::Fit), Ok(None));
        c.refresh(focus, None);
        c.disconnect();
        let next = connect(&mut c);
        c.callback(&next, Callback::Created);
        nav.device_pivot(&c, &id, &initial);
        assert_eq!(nav.pivot(&scene), p);
        assert_eq!(nav.device_input(vp, &c, &id, Change::Fit), Ok(None));
        assert_eq!(nav.view, before);
        assert_eq!(nav.device_input(vp, &c, &next, Change::Fit), Ok(Some(1)));
        assert_eq!(nav.view.projection.zoom, 1.);
    }
}
