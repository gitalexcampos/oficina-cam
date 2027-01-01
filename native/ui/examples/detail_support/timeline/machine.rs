//! Illustration only for the XYZ gantry and the ball tool of the live example.
//! Limits, contact decisions, NC and simulation times never read this layer.
use super::{inspection::Inspection, Buttons, Scene};
use oficina_parity::editor::view_preset::Camera;
use oficina_parity::render::{
    machine_pose::router_pose,
    machine_shape::{ball_stack_mesh, router_mesh, Mesh},
};
use oficina_ui::{
    render::{detail::DetailView, machine::MachineScene},
    simulation_inspector::Visibility,
};

pub(super) struct Router {
    pub frame: Mesh,
    pub tool: Mesh,
    prior: Camera,
    reach: f64,
    diameter: f64,
    holder: f64,
}
impl Router {
    // Same result, new simulation (machine-view.js:109-120).
    // Reopening always starts from the saved orientation.
    pub(super) fn bind_camera(&self, view: &mut DetailView, buttons: &mut Buttons) {
        let mut camera = self.prior;
        camera.projection.zoom = 1.;
        camera.projection.pan_x = 0.;
        camera.projection.pan_y = 0.;
        buttons.set_camera(camera);
        view.machine_bounds = Some(
            self.frame
                .bounds
                .as_slice()
                .try_into()
                .expect("eight gantry corners"),
        );
    }
    fn from_mounting(
        view: &DetailView,
        m: &[f64; 17],
        upper: f64,
        prior: Camera,
    ) -> Result<Self, &'static str> {
        let b = &view.block;
        let reach = m[4];
        let holder = m[7] - m[6];
        let diameter = 2. * m[2];
        if !(reach.is_finite() && reach > 0.) {
            return Err("reach");
        }
        if !(holder.is_finite() && holder > 0.) {
            return Err("holder");
        }
        if !(m[8].is_finite() && m[8] > 0.) {
            return Err("diameter");
        }
        if b.margin != [0., 0.] || m[3] != m[1] || m[6] != reach {
            return Err("machineGeometry");
        }
        let frame = router_mesh(b.size, b.bottom, b.top, upper, m[16])?;
        let tool = ball_stack_mesh(diameter, m[1], reach, m[5], m[7], m[8])?;
        Ok(Self {
            frame,
            tool,
            prior,
            reach,
            diameter,
            holder,
        })
    }
    pub fn current(&self, s: &Scene, flags: Visibility) -> Result<MachineScene<'_>, &'static str> {
        let view = &s.overlays.as_ref().ok_or("machineGeometry")?.view;
        let cursor = s.cursor.as_ref().ok_or("machineGeometry")?;
        let pose = router_pose(
            view.block.size,
            view.block.bottom,
            cursor.position(),
            self.reach,
            self.diameter,
            self.holder,
        )?;
        let contact = cursor.contact();
        Ok(MachineScene {
            frame: &self.frame,
            tool: flags.tool.then_some(&self.tool),
            pose,
            // This assembly's only monitored contact is the shank against stock.
            component: contact.map(|_| "shank"),
            collision: contact.is_some_and(|hit| hit.collision),
            near: contact.is_some_and(|hit| !hit.collision),
            transparent: flags.transparent,
        })
    }
}
impl Inspection {
    pub(super) fn toggle_machine(
        &mut self,
        view: &mut DetailView,
        buttons: &mut Buttons,
        m: &[f64; 17],
    ) {
        self.panel.machine.failure = None;
        if self.router.is_some() {
            self.stop_machine(view, buttons);
            return;
        }
        let camera = buttons.camera();
        let router = match Router::from_mounting(view, m, self.upper, camera) {
            Ok(machine) => machine,
            Err(key) => {
                self.panel.machine.failure = Some(key);
                return;
            }
        };
        router.bind_camera(view, buttons);
        self.router = Some(router);
        self.panel.machine.checked = true;
    }
    pub(super) fn stop_machine(&mut self, view: &mut DetailView, buttons: &mut Buttons) {
        if let Some(router) = self.router.take() {
            buttons.set_camera(router.prior);
        }
        self.panel.machine.checked = false;
        self.drawn_machine = false;
        view.machine_bounds = None;
    }
}
