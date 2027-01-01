//! Compare only geometry, work coordinates and the existing height suggestion.
use oficina_project_probe::machining::{self, holes, json, Value};

pub fn inspect(input: Value) -> Result<Value, String> {
    let at = input["stopAt"].as_u64();
    let polls = std::cell::Cell::new(0u64);
    let stop = || {
        polls.set(polls.get() + 1);
        at == Some(polls.get())
    };
    if input["probe"] == "instances" {
        return machining::compare(input, stop);
    }
    let selected = input["selected"].as_array().ok_or("INVALID_ARGUMENT")?;
    if let Some(layout) = input.get("layout") {
        let ids = input["ids"].as_array().ok_or("INVALID_ARGUMENT")?;
        if input["probe"] == "identity" {
            let matched = holes::matched_step_centers(layout, ids, selected, &stop)?;
            return Ok(json!({"matched":matched}));
        }
        let (profiles, rows) =
            holes::assembly_step_drill_list(layout, ids, &input["p"], selected, &stop)?;
        return Ok(json!({"profiles":profiles,"rows":rows}));
    }
    let (entries, rows) = holes::step_drill_list(
        &input["source"],
        &input["original"],
        &input["model"],
        &input["p"],
        selected,
        &stop,
    )?;
    let (profiles, faces): (Vec<_>, Vec<_>) =
        entries.into_iter().map(|e| (e.profile, e.faces)).unzip();
    let suggestion = if selected.is_empty() {
        Value::Null
    } else {
        let request = json!({"probe":"holes","action":"suggest","holes":selected,"profiles":profiles,
            "stockTop":input["p"]["top"],"originZ":input["originZ"]});
        match machining::compare(request, stop) {
            Ok(v) => v,
            Err(e) if e == "cancelled" => return Err(e),
            Err(e) => json!({"error":e}),
        }
    };
    Ok(json!({"profiles":profiles,"faces":faces,"rows":rows,"suggestion":suggestion}))
}

#[cfg(not(target_arch = "wasm32"))]
fn main() {
    use std::io::{stdin, BufRead};
    for line in stdin().lock().lines() {
        let request = machining::read_input(line.unwrap().as_bytes());
        let output = request
            .and_then(inspect)
            .unwrap_or_else(|e| json!({"error":e}));
        println!("{output}");
    }
}
