//! Saved positions of one indexed part: rotary.js::changeMachine and
//! calculateBatch with app.js::saveOperation, applyProjectMachine and
//! recalculateProgram. Nothing here authorizes simulation or NC output.
use crate::program::{Failure, Guards, Job, Outcome, Program, Refusal};
use oficina_parity::editor::{commands::Model, operation::OperationState};
use serde_json::{json, Value};

/// Stored as a label key. The view translates it with the other 3+1 labels.
pub const REVIEW_MACHINE: &str = "reviewMachine";
const REVIEW_REGION: &str = "Revise e confirme a região na aba Geometria.";

/// Name and reason of one row, still without translation.
pub type Failed = (String, String);

pub struct Sequence {
    program: Program<Value>,
    failures: Vec<Failed>,
    completed: usize,
}

pub struct Row<'a> {
    pub input: &'a Value,
    pub state: OperationState,
    pub reason: Option<&'a str>,
    pub result: Option<&'a Value>,
}

/// One dispatched position. The ticket inside the job rejects a reply that
/// arrives after Cancel or after the next position has started.
#[derive(Clone)]
pub struct Position(Job);

impl Position {
    pub fn progress(&self) -> (usize, usize) {
        self.0.progress()
    }

    pub fn name(&self) -> &str {
        self.0.row()["name"].as_str().unwrap_or_default()
    }
}

#[derive(Debug, PartialEq, Eq)]
pub enum Progress {
    Next,
    Done { total: usize, failures: Vec<Failed> },
}

fn refusal(error: Refusal) -> String {
    match error {
        Refusal::Busy | Refusal::Pending | Refusal::Rotation => "busy",
        Refusal::Limit => "Limite de 20 operações por programa.",
        Refusal::Stale => "REQUEST_EXPIRED",
        _ => "invalid",
    }
    .into()
}

// Both keys treat an absent or blank holder dimension as unknown.
fn holder(machine: &Value) -> [Option<f64>; 2] {
    ["holderDiameter", "holderLength"].map(|key| machine[key].as_f64())
}

/// applyProjectMachine. A new name alone never discards a toolpath.
pub fn machine_differs(before: &Value, after: &Value) -> bool {
    holder(before) != holder(after) || before["rotaryA"] != after["rotaryA"]
}

fn checked(result: Value) -> Result<Outcome<Value>, Failure> {
    let usable = |path: &Value| path.as_array().is_some_and(|points| !points.is_empty());
    let paths = result["paths"]
        .as_array()
        .is_some_and(|paths| !paths.is_empty() && paths.iter().all(usable));
    if !paths {
        return Err(Failure::Calculation("INVALID_PATH".into()));
    }
    // Plane fixtures are refused in 3+1, and any holder change clears the row.
    Ok(Outcome::checked(result, true, true, true))
}

impl Sequence {
    pub fn open(rows: &[Value]) -> Result<Self, String> {
        let complete = |row: &Value| {
            let p = &row["parameters"];
            p["rotaryAngle"].is_number() && row["name"].is_string()
        };
        if !rows.iter().all(complete) {
            return Err("invalid".into());
        }
        let guards = Guards {
            model: Model {
                indexed: true,
                ..Model::default()
            },
            ..Guards::default()
        };
        Ok(Self {
            program: Program::open(rows, guards).map_err(refusal)?,
            failures: vec![],
            completed: 0,
        })
    }

    pub fn inputs(&self) -> Value {
        Value::Array(self.program.ordered().cloned().collect())
    }

    pub fn rows(&self) -> Vec<Row<'_>> {
        self.program
            .ordered()
            .filter_map(|input| {
                let id = input["id"].as_u64()?;
                Some(Row {
                    input,
                    state: self.program.state(id).ok()?,
                    reason: self.program.reason(id),
                    result: self.program.result(id),
                })
            })
            .collect()
    }

    pub fn busy(&self) -> bool {
        self.program.running().is_some()
    }

    pub fn highlight(&self) -> Option<u64> {
        self.program.highlight()
    }

    pub fn next_id(&self) -> Result<u64, String> {
        self.program.next_operation_id().map_err(refusal)
    }

    pub fn select(&mut self, id: u64, selected: bool) -> Result<(), String> {
        self.program.select(id, selected).map_err(refusal)
    }

    pub fn remove(&mut self, id: u64) -> Result<(), String> {
        self.program.remove(id).map_err(refusal)
    }

    /// saveOperation. The first result is the displayed pose and keeps the order.
    pub fn save(&mut self, draft: &Value, results: Vec<Value>) -> Result<Vec<u64>, String> {
        let row = |parameters: Value| {
            let mut input = json!({"parameters":parameters,"toolNumber":draft["toolNumber"],
                "name":draft["name"],"needsAreaReview":draft["needsAreaReview"]==true});
            if let Some(coolant) = draft.get("coolant") {
                input["coolant"] = coolant.clone();
            }
            input
        };
        let mut added = Vec::new();
        if results.is_empty() {
            added.push((row(draft["parameters"].clone()), None));
        }
        for result in results {
            let input = row(result["p"].clone());
            let outcome = checked(result).map_err(|_| "INVALID_PATH")?;
            added.push((input, Some(outcome)));
        }
        self.program.append(added).map_err(refusal)
    }

    /// repeat() copies the one selected row. The copies wait for recalculation.
    pub fn source(&self) -> Result<Value, String> {
        match self.program.chosen()[..] {
            [id] => self
                .program
                .result(id)
                .map(|r| r["p"].clone())
                .ok_or("only".into()),
            _ => Err("only".into()),
        }
    }

    pub fn repeat(&mut self, copies: &[Value]) -> Result<Vec<u64>, String> {
        let [id] = self.program.chosen()[..] else {
            return Err("only".into());
        };
        let source = self.program.operation(id).ok_or("only")?;
        let added = copies.iter().map(|parameters| {
            let mut input = source.clone();
            input["parameters"] = parameters.clone();
            input["needsAreaReview"] = json!(false);
            (input, None)
        });
        let added = added.collect();
        self.program.append(added).map_err(refusal)
    }

    /// The caller already checked the new mounting at every saved angle.
    /// A renamed machine with the same axis and holder keeps the toolpaths.
    pub fn machine(&mut self, before: &Value, after: &Value) -> Result<bool, String> {
        if self.busy() {
            return Err("busy".into());
        }
        let changed = machine_differs(before, after);
        if changed {
            self.program
                .machine_changed(REVIEW_MACHINE)
                .map_err(refusal)?;
        }
        Ok(changed)
    }

    pub fn recalculate(&mut self) -> Result<Position, String> {
        let job = self.program.recalculate(None).map_err(refusal)?;
        self.failures.clear();
        self.completed = 0;
        Ok(Position(job))
    }

    pub fn current(&self) -> Option<Position> {
        self.program.running().cloned().map(Position)
    }

    /// Calculate this row in its own saved pose, never in the displayed one.
    pub fn request(&self, position: &Position, pose: &Value) -> Result<Value, String> {
        let row = match position.0.input() {
            Err(Refusal::Review) => return Err(REVIEW_REGION.into()),
            row => row.map_err(refusal)?,
        };
        let mut request = pose.clone();
        request["action"] = json!("drill");
        request["p"] = row["parameters"].clone();
        request["angle"] = row["parameters"]["rotaryAngle"].clone();
        request["entries"] = json!([]);
        // The editor state belongs to the draft. The machine output and the
        // assembly still refuse every row, as indexedContext does.
        let mut state = json!({});
        for key in ["postIndexed", "assembly"] {
            if let Some(value) = pose["state"].get(key) {
                state[key] = value.clone();
            }
        }
        request["state"] = state;
        Ok(request)
    }

    pub fn finish(
        &mut self,
        position: &Position,
        result: Result<Value, String>,
    ) -> Result<Progress, String> {
        let job = &position.0;
        let (index, total) = job.progress();
        let name = position.name().to_owned();
        let result = if job.needs_review() {
            Err(Failure::Calculation(REVIEW_REGION.into()))
        } else {
            result.map_err(Failure::Calculation).and_then(checked)
        };
        let note = match &result {
            Err(Failure::Calculation(note)) => Some(note.clone()),
            _ => None,
        };
        let next = self.program.finish(job, result, None).map_err(refusal)?;
        self.completed = index + 1;
        if let Some(note) = note {
            self.failures.push((name, note));
        }
        Ok(match next {
            Some(_) => Progress::Next,
            None => Progress::Done {
                total,
                failures: std::mem::take(&mut self.failures),
            },
        })
    }

    /// Finished positions stay. The remaining ones are still pending.
    pub fn cancel(&mut self) -> bool {
        self.program.cancel()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn row(id: u64, angle: f64) -> Value {
        json!({"id":id,"name":"Furação","toolNumber":4,"selected":true,
            "parameters":{"operation":"drill","tool":"drill","rotaryAngle":angle,"safe":28.288}})
    }

    fn reply(angle: f64) -> Value {
        json!({"p":{"operation":"drill","rotaryAngle":angle},"paths":[[[0,0,1],[0,0,0]]]})
    }

    fn machine() -> Value {
        json!({"name":"CNC","holderDiameter":14,"rotaryA":{"orientation":"A","maxFeed":290}})
    }

    fn calculated() -> Sequence {
        let rows = [row(1, 0.), row(2, 90.), row(5, 180.)];
        let mut saved = Sequence::open(&rows).unwrap();
        let mut position = saved.recalculate().unwrap();
        for angle in [0., 90., 180.] {
            saved.finish(&position, Ok(reply(angle))).unwrap();
            if let Some(next) = saved.current() {
                position = next;
            }
        }
        assert!(saved
            .rows()
            .iter()
            .all(|r| r.state == OperationState::Ready));
        saved
    }

    #[test]
    fn only_a_physical_machine_change_drops_every_saved_toolpath() {
        let mut saved = calculated();
        let before = machine();
        let inputs = saved.inputs();
        let mut renamed = before.clone();
        renamed["name"] = json!("Outra");
        renamed["holderLength"] = Value::Null;
        assert_eq!(saved.machine(&before, &renamed), Ok(false));
        assert!(saved.rows().iter().all(|r| r.result.is_some()));
        for (key, value) in [("maxFeed", json!(200)), ("orientation", json!("B"))] {
            let mut next = before.clone();
            next["rotaryA"][key] = value;
            let mut saved = calculated();
            assert_eq!(saved.machine(&before, &next), Ok(true));
            for r in saved.rows() {
                assert!(r.result.is_none());
                assert_eq!(r.state, OperationState::Stale);
                assert_eq!(r.reason, Some(REVIEW_MACHINE));
            }
            assert_eq!(saved.inputs(), inputs);
        }
        let mut holder = before.clone();
        holder["holderDiameter"] = json!(20);
        assert_eq!(saved.machine(&before, &holder), Ok(true));
    }

    #[test]
    fn a_row_to_review_fails_and_the_others_are_calculated() {
        let mut first = row(1, 0.);
        first["needsAreaReview"] = json!(true);
        let mut saved = Sequence::open(&[first, row(2, 90.)]).unwrap();
        let position = saved.recalculate().unwrap();
        let refused = saved.request(&position, &json!({"state":{}}));
        assert_eq!(refused, Err(REVIEW_REGION.into()));
        // Not even a plausible reply can replace the review.
        assert_eq!(saved.finish(&position, Ok(reply(0.))), Ok(Progress::Next));
        let next = saved.current().unwrap();
        let done = saved.finish(&next, Ok(reply(90.))).unwrap();
        let failures = vec![("Furação".to_owned(), REVIEW_REGION.to_owned())];
        assert_eq!(done, Progress::Done { total: 2, failures });
        assert!(!saved.busy());
        assert!(saved.rows()[0].result.is_none());
        assert!(saved.rows()[1].result.is_some());
    }

    #[test]
    fn recalculation_keeps_the_output_and_assembly_refusals() {
        let mut saved = Sequence::open(&[row(1, 0.)]).unwrap();
        let position = saved.recalculate().unwrap();
        let state = json!({"postIndexed":false,"assembly":true,"draft":true,"editing":true});
        let request = saved.request(&position, &json!({"state":state})).unwrap();
        assert_eq!(
            request["state"],
            json!({"postIndexed":false,"assembly":true})
        );
    }

    #[test]
    fn a_draft_to_review_is_saved_to_review() {
        let mut saved = Sequence::open(&[]).unwrap();
        let draft = json!({"toolNumber":4,"name":"Furação","needsAreaReview":true,
            "parameters":{"operation":"drill","tool":"drill","rotaryAngle":0}});
        saved.save(&draft, vec![]).unwrap();
        assert_eq!(saved.rows()[0].input["needsAreaReview"], true);
    }

    #[test]
    fn a_late_reply_never_reaches_another_position_or_a_new_run() {
        let mut saved = calculated();
        let old = saved.recalculate().unwrap();
        assert_eq!(saved.machine(&machine(), &json!({})), Err("busy".into()));
        assert!(saved.cancel());
        let expired = Err("REQUEST_EXPIRED".to_owned());
        assert_eq!(saved.finish(&old, Ok(reply(0.))), expired);
        assert!(saved.rows().iter().all(|r| r.result.is_none()));
        let first = saved.recalculate().unwrap();
        assert_eq!(saved.finish(&old, Ok(reply(0.))), expired);
        assert_eq!(saved.finish(&first, Ok(reply(0.))), Ok(Progress::Next));
        assert_eq!(saved.finish(&first, Ok(reply(90.))), expired);
        assert!(saved.cancel());
        let rows = saved.rows();
        assert_eq!(rows[0].state, OperationState::Ready);
        assert!(rows[1..].iter().all(|r| r.result.is_none()));
    }

    #[test]
    fn each_position_is_requested_at_its_own_angle() {
        let mut saved = calculated();
        let pose = json!({"probe":"poses","action":"preview","angle":37.5,"p":{},
            "entries":[1],"state":{"draft":true}});
        let first = saved.recalculate().unwrap();
        saved.finish(&first, Err("outside".into())).unwrap();
        let second = saved.current().unwrap();
        let request = saved.request(&second, &pose).unwrap();
        assert_eq!(request["angle"], 90.);
        assert_eq!(request["p"]["rotaryAngle"], 90.);
        assert_eq!(request["action"], "drill");
        assert_eq!(
            saved.finish(&second, Ok(json!({"paths":[]}))),
            Ok(Progress::Next)
        );
        let third = saved.current().unwrap();
        let failures = ["outside", "INVALID_PATH"];
        let failures = failures
            .map(|note| ("Furação".to_owned(), note.to_owned()))
            .to_vec();
        let done = Progress::Done { total: 3, failures };
        assert_eq!(saved.finish(&third, Ok(reply(180.))), Ok(done));
        let states: Vec<_> = saved.rows().iter().map(|r| r.state).collect();
        assert_eq!(
            states,
            [
                OperationState::Error,
                OperationState::Error,
                OperationState::Ready
            ]
        );
    }

    #[test]
    fn save_and_repeat_add_all_positions_or_none() {
        let mut saved = calculated();
        let draft = json!({"toolNumber":4,"name":""});
        assert_eq!(saved.source(), Err("only".into()));
        let results = vec![reply(-45.), reply(45.)];
        assert_eq!(saved.save(&draft, results), Ok(vec![6, 7]));
        for id in [1, 2, 5, 7] {
            saved.select(id, false).unwrap();
        }
        assert_eq!(saved.source().unwrap()["rotaryAngle"], -45.);
        let copies = vec![saved.source().unwrap(); 16];
        assert!(saved.repeat(&copies).is_err());
        assert_eq!(saved.rows().len(), 5);
        assert_eq!(saved.repeat(&copies[..15]).unwrap().len(), 15);
        let last = saved.rows().pop().unwrap();
        assert_eq!(last.state, OperationState::Pending);
        assert_eq!(last.input["name"], "Furação");
    }
}
