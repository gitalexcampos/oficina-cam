//! Isolated number lookup for the parity harness. No machining, persistence,
//! worker submission or approval event is accessible from the input.
use oficina_project_probe::{
    machining::{json, Value},
    program::{Guards, Program, Refusal, ToolNumberRequest},
    tooling::Library,
};

pub fn inspect(input: Value) -> Result<Value, String> {
    let invalid = "INVALID_ARGUMENT";
    let rows = input["rows"].as_array().ok_or(invalid)?;
    let fail = |e: Refusal| format!("{e:?}");
    let mut program = Program::<()>::open(rows, Guards::default()).map_err(fail)?;
    if let Some(id) = input["editing"].as_u64() {
        program.edit(id).map_err(fail)?;
    } else {
        program.start(input["draft"].clone()).map_err(fail)?;
    }
    let ticket = program.editor_ticket().ok_or(invalid)?;
    let backup = Library::default().backup();
    let lib = Library::open(
        input["library"].as_str().ok_or(invalid)?,
        &backup.presets,
        &backup.migrated,
    )?;
    let kind = input["kind"].as_str().ok_or(invalid)?;
    let request = match kind {
        "drillCycle" => ToolNumberRequest::DrillCycle(input["next"].as_str().ok_or(invalid)?),
        "seatType" => ToolNumberRequest::SeatType(input["next"].as_str().ok_or(invalid)?),
        "seat-example" => ToolNumberRequest::SeatExample,
        _ => return Err(invalid.into()),
    };
    let revision = program.changes().revision;
    let before = program.active().cloned();
    let plan = program
        .preview_tool_number(&ticket, &lib, request)
        .map_err(fail)?;
    if before.as_ref() != program.active()
        || program.changes().revision != revision
        || !program.ordered().eq(rows.iter())
        || program.preview().is_some()
        || program.running().is_some()
    {
        return Err("program changed during lookup".into());
    }
    Ok(
        json!({"number":plan.number,"id":plan.library_id,"retained":plan.retained,
        "others":plan.other_operations}),
    )
}

#[cfg(not(target_arch = "wasm32"))]
fn main() {
    use std::io::{stdin, BufRead};
    for line in stdin().lock().lines() {
        let output = oficina_project_probe::machining::read_input(line.unwrap().as_bytes())
            .and_then(inspect)
            .unwrap_or_else(|e| json!({"error":e}));
        println!("{output}");
    }
}
