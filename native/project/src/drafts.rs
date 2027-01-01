//! Detached editors from src/ui/draft-tree.js and src/projects/operation-drafts.js.
//! One shelf per setup/tab. This is editor state, never a source of results or consent.

pub mod plunge;
mod region;
pub use region::{confirm_region, review_parked_region, update_setup, ReviewError};
use serde_json::{json, Value};

const MAX_OPERATIONS: usize = 20;
const MAX_SAFE_INTEGER: u64 = (1 << 53) - 1;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum DraftError {
    Invalid,
    Duplicate,
    RotationPending,
    Limit,
}

#[derive(Clone, Debug, Default, PartialEq)]
pub struct Shelf(Vec<Value>);

fn input(mut draft: Value) -> Result<Value, DraftError> {
    let data = draft.as_object_mut().ok_or(DraftError::Invalid)?;
    data.retain(|k, _| {
        matches!(
            k.as_str(),
            "parameters"
                | "name"
                | "toolNumber"
                | "coolant"
                | "editingId"
                | "pending"
                | "editingDirty"
                | "needsAreaReview"
                | "rotationInputs"
                | "rotationPending"
                | "collisionBlocked"
        )
    });
    let Some(parameters) = data.get_mut("parameters").and_then(Value::as_object_mut) else {
        return Err(DraftError::Invalid);
    };
    for key in [
        "result",
        "paths",
        "trajectory",
        "flatDrillAuthorized",
        "verticalProfileAuthorized",
    ] {
        parameters.shift_remove(key);
    }
    if draft["parameters"]["operation"]
        .as_str()
        .is_none_or(str::is_empty)
    {
        return Err(DraftError::Invalid);
    }
    for field in [
        "editingDirty",
        "pending",
        "rotationPending",
        "needsAreaReview",
    ] {
        if draft.get(field).is_some_and(|v| !v.is_boolean()) {
            return Err(DraftError::Invalid);
        }
    }
    if draft["rotationPending"] == true {
        return Err(DraftError::RotationPending);
    }
    let pending = draft["pending"] == true;
    let dirty = draft["editingDirty"] == true;
    if draft["editingId"].is_null() {
        if !pending || dirty {
            return Err(DraftError::Invalid);
        }
    } else if !matches!(draft["editingId"].as_u64(), Some(1..=MAX_SAFE_INTEGER))
        || pending
        || !dirty
    {
        return Err(DraftError::Invalid);
    }
    Ok(draft)
}

impl Shelf {
    /// Cross-check already decoded editor records. Full project/mesh admission belongs to F4.
    pub fn restore(
        items: Option<&Value>,
        current: &Value,
        operations: &[Value],
    ) -> Result<Self, DraftError> {
        let Some(items) = items else {
            return Ok(Self::default());
        };
        let items = items.as_array().ok_or(DraftError::Invalid)?;
        if items.len() > MAX_OPERATIONS {
            return Err(DraftError::Invalid);
        }
        let mut restored = Self::default();
        for item in items {
            let draft = input(item.clone())?;
            if let Some(id) = draft["editingId"].as_u64() {
                if current["editingId"] == id || restored.edit(id).is_some() {
                    return Err(DraftError::Duplicate);
                }
                let saved = operations
                    .iter()
                    .find(|op| op["id"] == id)
                    .ok_or(DraftError::Invalid)?;
                if saved["parameters"]["operation"] != draft["parameters"]["operation"] {
                    return Err(DraftError::Invalid);
                }
            }
            restored.0.push(draft);
        }
        let active = current["pending"] == true && current["editingId"].is_null();
        if !items.is_empty()
            && operations.len() + restored.count() + usize::from(active) > MAX_OPERATIONS
        {
            return Err(DraftError::Limit);
        }
        Ok(restored)
    }

    pub fn snapshot(&self) -> Value {
        if self.is_empty() {
            json!({})
        } else {
            json!({"drafts":self.0})
        }
    }

    pub fn is_empty(&self) -> bool {
        self.0.is_empty()
    }

    pub fn len(&self) -> usize {
        self.0.len()
    }

    /// Only drafts for new operations consume additional slots.
    pub fn count(&self) -> usize {
        self.new_items().count()
    }

    pub fn new_items(&self) -> impl Iterator<Item = &Value> {
        self.0.iter().filter(|d| d["editingId"].is_null())
    }

    pub fn excluded_count(&self, live: bool, has_program: bool) -> usize {
        self.count() + usize::from(live && has_program)
    }

    pub fn edited(&self, chosen: Option<&[u64]>) -> bool {
        self.0.iter().any(|d| {
            d["editingId"]
                .as_u64()
                .is_some_and(|id| chosen.is_none_or(|ids| ids.contains(&id)))
        })
    }

    pub fn edit(&self, id: u64) -> Option<&Value> {
        self.0.iter().find(|d| d["editingId"] == id)
    }

    pub fn take_edit(&mut self, id: u64) -> Option<Value> {
        let index = self.0.iter().position(|d| d["editingId"] == id)?;
        Some(self.0.remove(index))
    }

    /// Index in the visible list. Saved edits appear on their operation instead.
    pub fn take_new(&mut self, index: usize) -> Option<Value> {
        let (slot, _) = self
            .0
            .iter()
            .enumerate()
            .filter(|(_, d)| d["editingId"].is_null())
            .nth(index)?;
        Some(self.0.remove(slot))
    }

    /// Call only for a pending new editor or a modified saved operation. Replacing a
    /// parked new item means taking it immediately after parking the current one.
    pub fn park(
        &mut self,
        draft: Value,
        saved_count: usize,
        replacing_new: bool,
    ) -> Result<(), DraftError> {
        let draft = input(draft)?;
        if let Some(id) = draft["editingId"].as_u64() {
            if self.edit(id).is_some() {
                return Err(DraftError::Duplicate);
            }
        } else if saved_count.saturating_add(self.count()) >= MAX_OPERATIONS
            && !(replacing_new && self.count() > 0)
        {
            return Err(DraftError::Limit);
        }
        self.0.push(draft);
        Ok(())
    }

    /// The caller provides mapped parameters from the geometry domain, never a
    /// declaration that the operator has confirmed the replacement geometry.
    pub fn transform(&mut self, geometry: bool, mut remap: impl FnMut(&mut Value)) {
        for draft in &mut self.0 {
            remap(&mut draft["parameters"]);
            if geometry {
                review_parked_region(draft);
            }
        }
    }

    pub fn update_setup(&mut self, setup: &Value) {
        self.transform(false, |p| update_setup(p, setup));
    }
}

/// app.js startNewOperation, after checking that the active editor is a pending new operation.
pub fn resume_family(
    current: &str,
    requested: &str,
    current_surface: bool,
    requested_surface: bool,
) -> bool {
    (requested != "parallel" || current_surface == requested_surface)
        && (current == requested || requested == "contours2d" && current == "adaptive2d")
}

/// operation-draft-state.js prepare. Inputs/defaults are the raw values of the controls.
pub fn prepare(fields: &mut Value, defaults: &Value, family: &str, dxf: bool) {
    for key in [
        "meshTolerance",
        "depth",
        "resolution",
        "adaptiveLoad",
        "adaptiveFineStep",
        "adaptiveHelixDiameter",
        "adaptiveRampAngle",
        "scallopHeight",
    ] {
        if let Some(value) = defaults.get(key) {
            fields[key] = value.clone();
        }
    }
    if dxf && !region::holes(family) {
        fields["limitBottomRef"] = json!("stock-bottom");
        fields["limitBottomOffset"] = json!("0");
    }
}

#[cfg(feature = "host")]
pub mod labels {
    use oficina_parity::editor::preferences::Language;

    // src/ui/draft-tree.js:5-12 in the application's INTERFACE_LANGUAGES order.
    const TEXT: [(&str, &str, &str); 10] = [
        (
            "Rascunho",
            "rascunho fica de fora",
            "rascunhos ficam de fora",
        ),
        ("Draft", "draft excluded", "drafts excluded"),
        ("Borrador", "borrador excluido", "borradores excluidos"),
        ("Entwurf", "Entwurf ausgelassen", "Entwürfe ausgelassen"),
        ("Bozza", "bozza esclusa", "bozze escluse"),
        ("Brouillon", "brouillon exclu", "brouillons exclus"),
        ("Черновик", "черновик исключён", "черновиков исключено"),
        ("Taslak", "taslak hariç", "taslak hariç"),
        ("Szkic", "szkic pominięty", "pominięte szkice"),
        ("草稿", "份草稿不匯出", "份草稿不匯出"),
    ];

    pub fn note(lang: Language, number: Option<&str>) -> String {
        format!("{} · T{}", TEXT[lang as usize].0, number.unwrap_or("—"))
    }

    pub fn excluded(lang: Language, count: usize) -> String {
        let (_, one, many) = TEXT[lang as usize];
        match count {
            0 => String::new(),
            1 => format!("1 {one}"),
            _ => format!("{count} {many}"),
        }
    }
}
