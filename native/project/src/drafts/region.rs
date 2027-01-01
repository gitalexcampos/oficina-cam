//! State-level checks from src/projects/{setup-update,project-regions}.js and app.js.
//! Remapping of actual faces and verification of lead geometry belong to the caller.

use serde_json::{json, Value};

pub(super) fn holes(family: &str) -> bool {
    matches!(family, "drill" | "bore" | "thread" | "screwSeat" | "tap")
}

fn revoke(p: &mut Value) {
    if p["operation"] == "parallel" {
        if let Some(leads) = p["leads"].as_object_mut() {
            leads.shift_remove("precleared");
        }
    }
    if p["zPrecleared"] == true {
        p["zPrecleared"] = json!(false);
    }
}

pub fn review_parked_region(draft: &mut Value) {
    let p = &mut draft["parameters"];
    revoke(p);
    if p["operation"] == "chamfer" {
        p["blankConfirmed"] = json!(false);
    }
    draft["needsAreaReview"] = json!(true);
}

fn margins(p: &Value) -> [f64; 4] {
    let margin = p["margin"].as_f64().unwrap_or(0.);
    [
        p["marginX"].as_f64().unwrap_or(margin),
        p["marginY"].as_f64().unwrap_or(margin),
        p["top"].as_f64().unwrap_or(0.),
        p["bottomMargin"].as_f64().unwrap_or(0.),
    ]
}

pub fn update_setup(p: &mut Value, setup: &Value) {
    let before = margins(p);
    for key in [
        "originAxis",
        "marginX",
        "marginY",
        "top",
        "bottomMargin",
        "originRef",
        "originPoint",
        "originZ",
        "originX",
        "originY",
        "originZValue",
    ] {
        if let Some(v) = setup.get(key) {
            p[key] = v.clone();
        }
    }
    if (p["leads"]["precleared"] == true || p["zPrecleared"] == true) && before != margins(p) {
        revoke(p);
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum ReviewError {
    Leads,
    ManualTabs,
    Region,
    InvalidCavities,
}

fn any(list: &Value) -> bool {
    list.as_array().is_some_and(|items| !items.is_empty())
}

/// project-area-confirm. Passing this check only allows the human review step.
/// A subsequent calculation still has to verify the geometry and limits.
pub fn confirm_region(p: &Value, leads_need_review: bool) -> Result<(), ReviewError> {
    if leads_need_review {
        return Err(ReviewError::Leads);
    }
    let family = p["operation"].as_str().ok_or(ReviewError::Region)?;
    if family == "profile2d"
        && p["profileTabs"] == true
        && p["profileTabPosition"] == "manual"
        && !any(&p["profileTabPoints"])
    {
        return Err(ReviewError::ManualTabs);
    }
    if holes(family) && !any(&p["drillHoles"]) {
        return Err(ReviewError::Region);
    }
    let selected = match p["areaMode"].as_str() {
        Some("faces") => ["cadFaces", "cadParallelFaces", "areaFaces"]
            .iter()
            .map(|&key| &p[key])
            .find(|v| !v.is_null())
            .is_some_and(any),
        Some("cavity") => match p.get("areaCavities") {
            None => p["areaCavity"].is_object(),
            Some(Value::Array(cavities)) => !cavities.is_empty(),
            _ => return Err(ReviewError::InvalidCavities),
        },
        Some("cad-pocket") => p["cadPocket"].is_object(),
        Some("dxf-profile") => any(&p["dxfProfileIds"]),
        Some("cad-profile") if p["cadProfiles"].is_null() => p["cadProfile"].is_object(),
        Some("cad-profile") => any(&p["cadProfiles"]),
        _ => true,
    };
    if selected {
        Ok(())
    } else {
        Err(ReviewError::Region)
    }
}

#[cfg(feature = "host")]
impl ReviewError {
    /// The lead editor supplies its own localized message for the exact unresolved lead.
    pub fn message(
        self,
        language: oficina_parity::editor::preferences::Language,
        leads_message: &str,
    ) -> String {
        let key = match self {
            Self::Leads => return leads_message.to_owned(),
            Self::ManualTabs => "Selecione as guias manuais antes de confirmar.",
            Self::Region => "Selecione a região desejada antes de confirmar.",
            Self::InvalidCavities => "Lista de cavidades inválida. Selecione novamente.",
        };
        language.text(key).to_owned()
    }
}
