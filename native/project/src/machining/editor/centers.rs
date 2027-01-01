//! app.js addDrillHole and the XYZ list. Stored coordinates are model XY.
use super::*;

const INVALID: &str = "Informe coordenadas X e Y válidas em G54.";

pub(super) fn xy(hole: &Value) -> Option<[f64; 2]> {
    Some([hole["xy"][0].as_f64()?, hole["xy"][1].as_f64()?])
}

/// G54 display for an XYZ model or the stock frame of a placed assembly.
pub fn center_rows(model: &Value, p: &Value) -> Option<Vec<([f64; 2], Option<f64>)>> {
    let (origin, _) = setup::reference(model, p).ok()?;
    let show_size = matches!(
        p["operation"].as_str(),
        Some("tap" | "bore" | "thread" | "screwSeat")
    ) || (p["operation"] == "drill" && p["tool"] == "flat");
    p["drillHoles"]
        .as_array()?
        .iter()
        .map(|hole| {
            let [x, y] = xy(hole)?;
            let [u, v, _] = origin.to_work([x, y, 0.]);
            let diameter = hole["radius"]
                .as_f64()
                .filter(|r| show_size && *r != 0.)
                .map(|r| 2. * r);
            Some(([u, v], diameter))
        })
        .collect()
}

/// Construct one candidate. Only the owner of the active draft may insert it.
pub fn manual_center(model: &Value, p: &Value, fields: [&str; 2]) -> Result<Value, String> {
    let (origin, _) = setup::reference(model, p).map_err(|_| INVALID)?;
    let [Some(u), Some(v)] = fields.map(|s| s.trim().parse::<f64>().ok().filter(|v| v.is_finite()))
    else {
        return Err(INVALID.into());
    };
    let [x, y, _] = origin.from_work([u, v, 0.]);
    if !x.is_finite() || !y.is_finite() {
        return Err(INVALID.into());
    }
    let holes = p["drillHoles"].as_array().ok_or(INVALID)?;
    for hole in holes {
        let [a, b] = xy(hole).ok_or(INVALID)?;
        if indexed_hypot(a - x, b - y) < 0.0005 {
            return Err("Há centros de furação repetidos.".into());
        }
    }
    if holes.len() >= 1000 {
        return Err("Selecione de 1 a 1000 centros para furar.".into());
    }
    Ok(json!({"kind":"manual","xy":[x,y]}))
}

impl Editor {
    pub fn has_centers(&self) -> bool {
        matches!(
            self.setting("operation"),
            Some("drill" | "bore" | "tap" | "thread" | "screwSeat")
        ) && self.setup_available()
            && self
                .parameters()
                .is_some_and(|p| p["drillHoles"].is_array())
    }

    // The UI groups tapping with hole milling, but ordinary drilling
    // (including flat tools) has no same-diameter action.
    fn hole_milling(&self) -> bool {
        matches!(
            self.setting("operation"),
            Some("tap" | "bore" | "thread" | "screwSeat")
        )
    }

    /// None hides the control. A manual last point has no diameter to match.
    pub fn same_diameter_available(&self) -> Option<bool> {
        let model = &self.source["model"];
        if !self.has_centers() || !self.hole_milling() {
            return None;
        }
        let kind = if self.step_available() {
            "step"
        } else if model["dxf"].is_object() && model["dxf"].get("vectorPaths").is_none() {
            "dxf"
        } else {
            return None;
        };
        let holes = self.parameters()?["drillHoles"].as_array()?;
        Some(holes.last().is_some_and(|hole| {
            hole["kind"] == kind && hole["radius"].as_f64().is_some_and(|r| r > 0.)
        }))
    }

    /// app.js pick-same-holes. Rebuild the profile IDs and exact circle
    /// geometry from the current drawing. Only publish a complete match.
    pub fn select_same_diameter(&mut self) -> Result<(), String> {
        use crate::imports::{drawing_paths, drawing_size, validate_drawing_selection};
        const CIRCLE: &str = "Escolha um perfil circular fechado para obter o centro.";
        if self.same_diameter_available() != Some(true) {
            return Err("Selecione primeiro um círculo para comparar os diâmetros.".into());
        }
        let mut p = self.parameters().ok_or(CIRCLE)?.clone();
        let model = &self.source["model"];
        let dxf = &model["dxf"];
        if !self.step_available() {
            let size = drawing_size(dxf).map_err(|_| CIRCLE)?;
            if model["size"].as_array().is_none_or(|a| a.len() != 3)
                || size
                    .iter()
                    .enumerate()
                    .any(|(i, &n)| model["size"][i].as_f64() != Some(n))
            {
                return Err(CIRCLE.into());
            }
        }
        let holes = p["drillHoles"].as_array().ok_or(CIRCLE)?;
        if holes.len() > 1000 {
            return Err("Selecione de 1 a 1000 centros para furar.".into());
        }
        if holes
            .iter()
            .any(|h| xy(h).is_none() || h["xy"].as_array().is_none_or(|q| q.len() != 2))
        {
            return Err(CIRCLE.into());
        }
        if self.step_available() {
            let profiles = self.step_profiles()?;
            let request = json!({"action":"matching","kind":"step","profiles":profiles,"holes":holes,"maxHoles":1000});
            p["drillHoles"] = crate::machining::holes::probe(&request, &|| false)?;
            return self.replace_centers(p);
        }
        let paths = drawing_paths(dxf).map_err(|_| CIRCLE)?;
        validate_drawing_selection(&paths, &p).map_err(|_| CIRCLE)?;
        let profiles:Vec<_>=paths.iter().filter(|path|path.kind=="closed").filter_map(|path|{
            let circle=path.circle.as_ref()?;
            Some(json!({"kind":path.kind,"id":path.id,"circle":{"center":circle.center,"radius":circle.radius}}))
        }).collect();
        let request = json!({"action":"matching","kind":"dxf","profiles":profiles,"holes":holes,"maxHoles":1000});
        p["drillHoles"] = crate::machining::holes::probe(&request, &|| false)?;
        self.replace_centers(p)
    }

    pub fn center_list(&self) -> Option<Vec<([f64; 2], Option<f64>)>> {
        if !self.has_centers() {
            return None;
        }
        center_rows(&self.source["model"], self.parameters()?)
    }

    pub fn pilot_confirmation(&self) -> Option<(&'static str, bool)> {
        if !self.has_centers() {
            return None;
        }
        let p = self.parameters()?;
        let label=match self.setting("operation")? {
            "drill" if matches!(self.setting("drillCycle"),Some("ream"|"countersink")) =>
                "Confirmo o pré-furo em todos os centros, medido a partir do topo do bloco.",
            "tap" => "Confirmo o pré-furo de todos os centros conforme o fabricante do macho.",
            "thread" if p["threadSide"]=="external" =>
                "Confirmo o ressalto preparado e o espaço livre ao redor até a profundidade definida.",
            "bore" if self.field("pilotDiameter")==Some(0.) =>return None,
            "thread"|"bore"|"screwSeat" =>"Confirmo o pré-furo já aberto, com diâmetro e profundidade suficientes.",
            _=>return None,
        };
        Some((label, p["blankConfirmed"] == true))
    }

    pub fn set_pilot_confirmation(&mut self, checked: bool) -> Result<(), String> {
        self.pilot_confirmation().ok_or("INVALID_ARGUMENT")?;
        let mut p = self.parameters().ok_or("INVALID_ARGUMENT")?.clone();
        p["blankConfirmed"] = json!(checked);
        self.change(p, None)
    }

    pub(super) fn replace_centers(&mut self, mut p: Value) -> Result<(), String> {
        if p.get("blankConfirmed").is_some() || self.pilot_confirmation().is_some() {
            p["blankConfirmed"] = json!(false);
        }
        self.change(p, None)
    }

    pub fn add_center(&mut self, fields: [&str; 2]) -> Result<(), String> {
        if !self.has_centers() {
            return Err("INVALID_ARGUMENT".into());
        }
        let mut p = self.parameters().ok_or(INVALID)?.clone();
        let candidate = manual_center(&self.source["model"], &p, fields)?;
        p["drillHoles"]
            .as_array_mut()
            .ok_or(INVALID)?
            .push(candidate);
        self.replace_centers(p)
    }

    pub fn remove_center(&mut self, index: usize) -> Result<(), String> {
        if !self.has_centers() {
            return Err("INVALID_ARGUMENT".into());
        }
        let mut p = self.parameters().ok_or(INVALID)?.clone();
        let holes = p["drillHoles"].as_array_mut().ok_or(INVALID)?;
        if index >= holes.len() {
            return Err("INVALID_ARGUMENT".into());
        }
        holes.remove(index);
        self.replace_centers(p)
    }
}
