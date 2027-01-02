//! In-memory snapshots for one editor. The host supplies the independent target.
//! No rows, post preferences or warnings are sent to the calculation worker.
use super::*;

const INVALID: &str = "INVALID_ARGUMENT";

pub(super) struct Setup {
    pub(super) post: String,
    manual_pause: bool,
    incomplete_number: bool,
}

impl Setup {
    pub(super) fn resolve<'a>(
        snapshot: &'a Value,
        target: &Target,
    ) -> Result<(Self, &'a [Value]), String> {
        let keys = [
            "project",
            "setup",
            "revision",
            "post",
            "manualPause",
            "rows",
        ];
        if snapshot.as_object().is_none_or(|m| m.len() != keys.len())
            || snapshot["project"] != target.project
            || snapshot["setup"] != target.setup
            || snapshot["revision"].as_u64() != Some(target.revision)
        {
            return Err(INVALID.into());
        }
        let post = snapshot["post"]
            .as_str()
            .filter(|s| !s.is_empty())
            .ok_or(INVALID)?;
        let pause = snapshot["manualPause"].as_bool().ok_or(INVALID)?;
        let rows = snapshot["rows"].as_array().ok_or(INVALID)?;
        // This snapshot is an editor projection. Unresolved stock dependencies
        // and external operations need their own host and cannot enter F5 here.
        if rows.iter().any(|row| {
            !row["name"].is_string()
                || !row["externalOperation"].is_null()
                || !row["stockFrom"].is_null()
        }) {
            return Err(INVALID.into());
        }
        Ok((
            Self {
                post: post.to_owned(),
                manual_pause: pause,
                incomplete_number: false,
            },
            rows,
        ))
    }
}

impl Editor {
    pub fn setup_rows(&self) -> impl Iterator<Item = &Value> {
        self.program.ordered()
    }

    pub fn has_setup_program(&self) -> bool {
        self.setup.is_some()
    }

    pub fn number_complete(&self) -> bool {
        self.setup.as_ref().is_none_or(|s| !s.incomplete_number)
    }

    pub(super) fn number_replaced(&mut self) {
        if let Some(setup) = &mut self.setup {
            setup.incomplete_number = false;
        }
    }

    // Unfinished text belongs to the input field, never to a program or worker.
    pub fn type_tool_number(&mut self, text: &str) -> Result<(), String> {
        let setup = self.setup.as_mut().ok_or(INVALID)?;
        let number = text
            .trim()
            .parse::<f64>()
            .ok()
            .filter(|v| v.fract() == 0. && (1.0..=999.0).contains(v))
            .map(|v| v as u64);
        self.program
            .edit_number(number)
            .map_err(|e| message(self.language, e))?;
        setup.incomplete_number = number.is_none();
        Ok(())
    }

    pub fn tool_warning(&self) -> Option<String> {
        let setup = self.setup.as_ref()?;
        let number = self.tool_number()?;
        let current = self.parameters()?;
        let mut different = false;
        let mut names = Vec::new();
        for row in self.program.ordered() {
            if row["id"].as_u64() == self.editing_id() || row["toolNumber"].as_u64() != Some(number)
            {
                continue;
            }
            names.push(format!("“{}”", row["name"].as_str()?));
            different |= !same_cutter(current, &row["parameters"]);
        }
        if names.is_empty() {
            return None;
        }
        let l = self.language;
        let mut text = format!(
            "{}{number} {} {}. {}",
            l.text("Atenção: T"),
            l.text("também é usada em"),
            names.join(", "),
            l.text("Cada operação mantém os seus próprios parâmetros de fresa.")
        );
        if different {
            text.push(' ');
            text.push_str(l.text(if setup.post == "mach3" && !setup.manual_pause {
                concat!(
                    "Há fresas diferentes com esse número; o G-code usará Tn M6. ",
                    "As macros do Mach3 precisam executar a troca mesmo quando T se repete."
                )
            } else {
                "Use um número de ferramenta diferente para cada geometria de fresa."
            }));
        }
        Some(text)
    }
}

// program.js::toolSignature for the advisory only. No controller permission.
// The field values come from resolved parameters, with JS number equality.
fn equal(a: &Value, b: &Value) -> bool {
    if let (Some(x), Some(y)) = (a.as_f64(), b.as_f64()) {
        x == y
    } else {
        a == b
    }
}

fn reach(p: &Value) -> &Value {
    if p["reach"].is_null() || p["reach"] == "" {
        &p["flute"]
    } else {
        &p["reach"]
    }
}

fn numeric(p: &Value, key: &str, fallback: f64) -> Option<f64> {
    if p[key].is_null() {
        Some(fallback)
    } else {
        p[key].as_f64()
    }
}

fn same_form(a: &Value, b: &Value) -> bool {
    let (Some(left), Some(right)) = (a["points"].as_array(), b["points"].as_array()) else {
        return false;
    };
    left.len() == right.len()
        && left.iter().zip(right).all(|(p, q)| {
            equal(&p["r"], &q["r"])
                && equal(&p["z"], &q["z"])
                && numeric(p, "bulge", 0.) == numeric(q, "bulge", 0.)
        })
        && ["neck", "bearing"].iter().all(|&k| {
            equal(&a[k]["diameter"], &b[k]["diameter"]) && equal(&a[k]["height"], &b[k]["height"])
        })
        && equal(&a["bearing"]["position"], &b["bearing"]["position"])
}

fn same_cutter(a: &Value, b: &Value) -> bool {
    let Some(kind) = a["tool"].as_str() else {
        return false;
    };
    if a["tool"] != b["tool"]
        || !equal(&a["diameter"], &b["diameter"])
        || !equal(&a["flute"], &b["flute"])
        || !equal(reach(a), reach(b))
        || numeric(a, "flutes", 2.) != numeric(b, "flutes", 2.)
    {
        return false;
    }
    let extra: &[&str] = match kind {
        "tap" => &[
            "tapKind",
            "threadPitch",
            "threadHand",
            "tapLeadLength",
            "shankDiameter",
        ],
        "threadMill" => &[
            "neckDiameter",
            "neckLength",
            "shankDiameter",
            "threadAngle",
            "threadTeeth",
            "threadPitchMin",
            "threadPitchMax",
        ],
        "form" => {
            if !same_form(&a["formProfile"], &b["formProfile"]) {
                return false;
            }
            &["shankDiameter"]
        }
        "barrel" => &[
            "cornerRadius",
            "barrelRadius",
            "tipDiameter",
            "shankDiameter",
        ],
        "bull" | "roundover" => &["cornerRadius", "shankDiameter"],
        "tapered-flat" => &["taperAngle", "shankDiameter"],
        "face-mill" => &["leadAngle", "bodyDiameter", "bodyLength", "shankDiameter"],
        "t-slot" | "keyhole" => {
            if ["neckCutting", "keyholePlunge"]
                .iter()
                .any(|&k| (a[k] == true) != (b[k] == true))
            {
                return false;
            }
            &["neckDiameter", "neckLength", "shankDiameter"]
        }
        "dovetail" => &[
            "dovetailAngle",
            "neckDiameter",
            "neckLength",
            "shankDiameter",
        ],
        "vbit" => &["vAngle", "tipDiameter"],
        "tapered-ball" => &["taperAngle"],
        "drill" => {
            let special = |p: &Value| {
                p["drillKind"]
                    .as_str()
                    .is_some_and(|s| !s.is_empty() && s != "twist")
            };
            if special(a) || special(b) {
                &[
                    "drillAngle",
                    "drillKind",
                    "drillTipDiameter",
                    "drillPilotAngle",
                    "drillPilotLength",
                    "shankDiameter",
                ]
            } else {
                &["drillAngle"]
            }
        }
        _ => &[],
    };
    extra.iter().all(|&key| equal(&a[key], &b[key]))
}
