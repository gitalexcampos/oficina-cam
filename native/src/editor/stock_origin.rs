//! src/app/app.js:585–594, 616–626, 2595–2604. Only the isolated XYZ
//! draft with no stored operations or parked edits. The host owns picker
//! activation, collision-free input routing, redraw and persistence.
use super::draft::ProjectChanges;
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
        let name = POINTS
            .get(usize::from(point))
            .ok_or(Refusal::InvalidPoint)?;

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
