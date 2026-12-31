//! src/app/app.js:585–594, 616–626, 2595–2604. Only the isolated XYZ
//! draft with no stored operations or parked edits. The host owns event routing,
//! cancellation of other active tools, redraw and persistence.
use super::{
    draft::ProjectChanges,
    view_preset::{Camera, Preset},
};
use crate::cam::work_origin::{resolve_origin, Origin, OriginError, Parameters, Plane};

const POINTS: [&str; 9] = [
    "canto X mínimo, Y mínimo",
    "meio da borda Y mínimo",
    "canto X máximo, Y mínimo",
    "meio da borda X mínimo",
    "centro do bloco",
    "meio da borda X máximo",
    "canto X mínimo, Y máximo",
    "meio da borda Y máximo",
    "canto X máximo, Y máximo",
];

/// Shared with the accessible labels of the block handles.
pub fn point_name(point: u8) -> Option<&'static str> {
    POINTS.get(usize::from(point)).copied()
}

/// The stock-only picker is applicable while the simulation is active or
/// its panel is open. Outside that context geometry has its own priority.
#[derive(Clone, Copy, Debug)]
pub struct StockContext {
    pub rotary: bool,
    pub xyz_workbench: bool,
    pub button_disabled: bool,
    pub simulation_active: bool,
    pub panel_open: bool,
}

/// Event sources have distinct default focus and propagation behaviour.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Cancel {
    Toggle,
    TabletFooter,
    Escape,
}

/// The workspace must still decide whether it can close the inspector.
/// Do not clear the simulation directly from the picker (workspace.js:575).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Dismissal {
    KeepToggleFocus,
    ReleaseFooterFocus,
    FocusToggleThenRequestInspectorClose,
}

/// The live calculation and its simulation must leave together. Their
/// concrete owner belongs to the host. A reset of stock alone is insufficient.
pub struct DraftOrigin<'a, Geometry, Preview> {
    pub size: [f64; 3],
    pub parameters: Parameters<'a>,
    pub geometry: Option<Geometry>,
    pub preview: Option<Preview>,
    pub project: ProjectChanges,
    pub calculation_version: u64,
    pub picking: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Refusal {
    Closed,
    ProjectIo,
    Recalculating,
    InvalidPoint,
}

#[derive(Debug)]
pub struct Confirmation {
    pub origin: Result<Origin, OriginError>,
    pub message: String,
    pub status: String,
}

impl<G, P> DraftOrigin<'_, G, P> {
    /// app.js:2566–2574. Pause at the published cursor, not at a requested
    /// future time. The host cancels pending publication in the same callback.
    /// The camera adjustment is automatic and must not mark a project edit.
    pub fn open_stock_picker(
        &mut self,
        access: StockContext,
        camera: &mut Camera,
        axis_angle: f64,
        trig: fn(f64) -> (f64, f64),
        pause: impl FnOnce(&mut P),
    ) -> bool {
        if access.rotary
            || access.button_disabled
            || !access.xyz_workbench
            || !(access.simulation_active || access.panel_open)
        {
            return false;
        }
        if trig(camera.angles[1]).1.abs() < 0.12 {
            *camera = camera.apply(Preset::Isometric, axis_angle);
        }
        self.picking = true;
        if let Some(preview) = self.preview.as_mut() {
            pause(preview);
        }
        true
    }

    /// app.js:2610–2612, tablet.js:139–142. Only inspector closure restores
    /// the saved camera and drops playback. The calculation stays published.
    pub fn cancel_stock_picker(&mut self, source: Cancel) -> Option<Dismissal> {
        if !std::mem::take(&mut self.picking) {
            return None;
        }
        Some(match source {
            Cancel::Toggle => Dismissal::KeepToggleFocus,
            Cancel::TabletFooter => Dismissal::ReleaseFooterFocus,
            Cancel::Escape => Dismissal::FocusToggleThenRequestInspectorClose,
        })
    }

    /// The host admits only a stock button. Geometry targets have a separate
    /// priority check in the main application when simulation is not open.
    pub fn choose(
        &mut self,
        point: u8,
        plane: Plane,
        project_io_busy: bool,
        recalculating: bool,
    ) -> Result<Confirmation, Refusal> {
        if !self.picking {
            return Err(Refusal::Closed);
        }
        if project_io_busy {
            return Err(Refusal::ProjectIo);
        }
        if recalculating {
            return Err(Refusal::Recalculating);
        }
        let name = point_name(point).ok_or(Refusal::InvalidPoint)?;

        // applyStockOrigin changes only this binding. Preserve the dormant
        // custom coordinates, axis, margins, draft flags and open panel.
        self.geometry = None;
        self.parameters.origin_ref = Some("stock");
        self.parameters.origin_point = Some(f64::from(point));
        self.parameters.origin_z = Some(plane.reference());
        self.picking = false;
        self.preview = None;
        self.calculation_version += 1;
        self.project.mark();

        // currentOrigin catches a bad setup after invalidation. The previous
        // preview must not become available again when resolution fails.
        let origin = resolve_origin(self.size, &self.parameters);
        let label = origin.as_ref().map_or("confira o painel", |o| o.z_label);
        let face = match plane {
            Plane::Top => "topo",
            Plane::Bottom => "base",
        };
        Ok(Confirmation {
            origin,
            message: format!("XY: {name}. Z: {label}. Recalcule o percurso."),
            status: format!(
                "Zero definido na vista 3D: {face} do bloco. Calcule novamente o percurso."
            ),
        })
    }
}
