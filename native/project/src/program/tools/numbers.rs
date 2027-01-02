//! T numbers for drill-cycles-ui.js and selectSeatTool. Read the entire live
//! setup. A preview neither changes an editor nor reserves or approves a tool.
use super::*;

pub enum ToolNumberRequest<'a> {
    DrillCycle(&'a str),
    SeatType(&'a str),
    SeatExample,
}

#[derive(Debug, PartialEq, Eq)]
pub struct ToolNumberPreview {
    pub number: u64,
    pub library_id: Option<String>,
    pub retained: bool,
    pub other_operations: Vec<u64>,
}

pub(crate) fn drill_kind(cycle: &str) -> Result<&'static str, Refusal> {
    match cycle {
        "simple" | "peck" | "chipBreak" | "dwell" => Ok("twist"),
        "center" => Ok("center"),
        "countersink" => Ok("countersink"),
        "ream" => Ok("reamer"),
        _ => Err(Refusal::Invalid),
    }
}

impl<T> Program<T> {
    // app.js::exampleToolNumber counts every saved row, including the
    // current one. The detached draft and the shelf do not occupy numbers.
    fn example_tool_number(&self, library: &Library) -> Result<u64, Refusal> {
        let mut used = [false; 1000];
        for row in library.tools().iter().chain(self.ordered()) {
            let Some(n @ 1..=999) = row["toolNumber"].as_u64() else {
                return Err(Refusal::Invalid);
            };
            used[n as usize] = true;
        }
        (1..=999).find(|&n| !used[n as usize]).ok_or_else(|| {
            Refusal::Tool("Não há número T disponível para a ferramenta padrão.".into())
        })
    }

    /// The host must use the current setup's Program and library. This only
    /// resolves the number. It cannot decide geometry, example visibility,
    /// mounting, signature compatibility or calculation eligibility.
    pub fn preview_tool_number(
        &self,
        ticket: &Ticket,
        library: &Library,
        request: ToolNumberRequest<'_>,
    ) -> Result<ToolNumberPreview, Refusal> {
        let row = self.target(ticket)?;
        let p = &row["parameters"];
        if self.guards.model.assembly
            || self.guards.model.indexed
            || p.get("assemblyIds").is_some()
            || p.get("rotaryAngle").is_some()
            || !p["cylinderTrace"].is_null()
            || p.get("rotaryFinish")
                .is_some_and(|v| !v.is_null() && v != false)
            || p.get("workbench").is_some_and(|v| v != "xyz")
        {
            return Err(Refusal::Invalid);
        }
        let default = |op: &str, kind: &str| -> Result<_, Refusal> {
            let tool = library
                .default_tool(op, Some(kind))
                .map_err(Refusal::Tool)?;
            let id = tool["id"].as_str().map(str::to_owned);
            // The ordinary seat fallback keeps the library's own T. Only a
            // drill example and the explicit 16 mm V example consult entries.
            let number = if op == "drill" && id.is_none() {
                self.example_tool_number(library)?
            } else {
                tool["toolNumber"].as_u64().ok_or(Refusal::Invalid)?
            };
            Ok((number, id, false))
        };
        let current_number = row["toolNumber"].as_u64().ok_or(Refusal::Invalid)?;
        let keep = || {
            let id = p["libraryToolId"].as_str().filter(|s| !s.is_empty());
            (current_number, id.map(str::to_owned), true)
        };
        let (number, library_id, retained) = match request {
            ToolNumberRequest::DrillCycle(next) if p["operation"] == "drill" => {
                let before = drill_kind(p["drillCycle"].as_str().ok_or(Refusal::Invalid)?)?;
                let kind = drill_kind(next)?;
                if before == kind && (p["tool"] != "flat" || matches!(next, "simple" | "peck")) {
                    keep()
                } else {
                    default("drill", kind)?
                }
            }
            ToolNumberRequest::SeatType(next) if p["operation"] == "screwSeat" => {
                let required = match next {
                    "countersink" => "vbit",
                    "counterbore" | "spotface" => "flat",
                    _ => return Err(Refusal::Invalid),
                };
                if p["tool"] == required {
                    keep()
                } else {
                    default("screwSeat", next)?
                }
            }
            ToolNumberRequest::SeatExample
                if p["operation"] == "screwSeat"
                    && p["seatType"] == "countersink"
                    && p["seatAngle"].as_f64() == Some(90.) =>
            {
                (self.example_tool_number(library)?, None, false)
            }
            _ => return Err(Refusal::Invalid),
        };
        // updateToolNumberWarning excludes the row being edited only here.
        let other_operations = self
            .ordered()
            .filter(|r| {
                r["id"].as_u64() != self.editing_id() && r["toolNumber"].as_u64() == Some(number)
            })
            .filter_map(|r| r["id"].as_u64())
            .collect();
        Ok(ToolNumberPreview {
            number,
            library_id,
            retained,
            other_operations,
        })
    }
}
