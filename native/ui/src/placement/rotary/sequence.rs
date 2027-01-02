//! Saved 3+1 rows beside the setup, in the order of the navigator: positions,
//! operations, repeats and recalculation. No row here authorizes NC output.
use super::*;
use egui::{Button, ScrollArea, Ui};
use oficina_project_probe::machining::{Position, Progress, Sequence};

pub(super) struct Saved {
    pub(super) list: Sequence,
    expanded: bool,
    #[cfg(target_arch = "wasm32")]
    run: Option<Position>,
}

/// operation-state.js. The same symbols as in the classic list.
fn icon(state: &str) -> &'static str {
    match state {
        "dirty" => "✎",
        "stale" => "↻",
        "error" => "!",
        "collision" => "⚠",
        "review" => "◇",
        "calculating" => "◷",
        "ready" => "✓",
        _ => "○",
    }
}

fn brief(result: &Value) -> Value {
    json!({"p":result["p"],"paths":result["paths"]})
}

impl Saved {
    /// Only a complete list of operations opens the sequence. A snapshot with
    /// angles alone still serves the isolated preview of one operation.
    pub(super) fn open(request: &mut Value) -> Result<Option<Self>, String> {
        let Some(rows) = request["entries"].as_array() else {
            return Ok(None);
        };
        if rows.iter().any(|row| row.get("id").is_none()) {
            return Ok(None);
        }
        let list = Sequence::open(rows)?;
        // From here on the flag lives in the draft and in each saved row.
        if let Some(fields) = request.as_object_mut() {
            fields.remove("needsAreaReview");
        }
        let holes = |h: &Value| h.as_array().is_some_and(|h| !h.is_empty());
        if holes(&request["p"]["drillHoles"]) {
            request["state"]["draft"] = json!(true);
        }
        Ok(Some(Self {
            list,
            expanded: false,
            #[cfg(target_arch = "wasm32")]
            run: None,
        }))
    }

    pub(super) fn output(&self, panel: &Rotary) -> Value {
        let rows: Vec<_> = self
            .list
            .rows()
            .iter()
            .map(|row| {
                let mut out = row.input.clone();
                out["state"] = json!(row.state.key());
                out["reason"] = json!(row.reason.map(|key| panel.describe(key)));
                out["result"] = row.result.map_or(Value::Null, brief);
                out
            })
            .collect();
        let preview = panel
            .batch
            .results()
            .map(|r| r.iter().map(brief).collect::<Vec<_>>());
        json!({"config":panel.applied["config"],"view":panel.applied["view"],
            "rotation":panel.request["rotation"],"rows":rows,"preview":preview,
            "draft":panel.request["state"]["draft"]==true,
            "pendingRotation":panel.request["state"]["pendingRotation"]==true})
    }
}

impl Rotary {
    /// Work sent to the browser worker. Windows calculates within the click.
    pub(super) fn working(&self) -> bool {
        let saved = self.saved.as_ref().is_some_and(|s| s.list.busy());
        saved || self.batch.busy()
    }

    pub(super) fn refresh_access(&mut self) {
        let Some(saved) = &self.saved else {
            return;
        };
        self.request["entries"] = saved.list.inputs();
        self.locked = indexed_access(&self.request).err().unwrap_or_default();
    }

    /// resetDraft. The next operation chooses its own geometry.
    pub(super) fn clear_draft(&mut self) {
        self.batch.invalidate();
        self.batch.review = false;
        self.reset_extras();
        self.request["p"]["drillHoles"] = json!([]);
        self.request["state"]["draft"] = json!(false);
        if let Some(p) = self.request["p"].as_object_mut() {
            p.remove("rotarySides");
        }
        self.refresh_access();
    }

    pub fn host(&mut self, command: &Value) -> Result<(), String> {
        let result = if let Some(machine) = command.get("machine") {
            self.change_machine(machine.clone())
        } else if let Some(operation) = command.get("operation") {
            self.choose_operation(operation.clone())
        } else {
            Err("invalid".into())
        };
        self.failure = result.as_ref().err().cloned().unwrap_or_default();
        result
    }

    /// Parameters confirmed in the operation editor for the displayed pose.
    fn choose_operation(&mut self, p: Value) -> Result<(), String> {
        if self.working() {
            return Err("busy".into());
        }
        // startNewOperation applies the edited stock first, or stops there.
        self.apply_stock()?;
        self.request["p"] = p;
        self.request["state"]["draft"] = json!(true);
        self.batch.machine(&self.request);
        self.batch.review = false;
        self.batch.invalidate();
        self.posed();
        self.refresh_access();
        self.status = self.label("ui.changed").into();
        Ok(())
    }

    pub(super) fn add_label(&self) -> String {
        match self.batch.results().map(<[Value]>::len) {
            Some(n) if n > 1 && self.batch.multiple => {
                self.label("batchAdd").replace("{n}", &n.to_string())
            }
            _ => self.label("ui.add").into(),
        }
    }

    fn add(&mut self) -> Result<(), String> {
        if self.pending() {
            return Err("pending".into());
        }
        let results = self.batch.results().unwrap_or_default();
        if results.is_empty() && self.batch.multiple {
            return Err("batchFirst".into());
        }
        let p = &self.request["p"];
        if results.is_empty() && p["drillHoles"].as_array().is_none_or(Vec::is_empty) {
            return Err("Selecione de 1 a 1000 centros para furar.".into());
        }
        let count = if self.batch.multiple {
            results.len()
        } else {
            1
        };
        let results: Vec<_> = results.iter().take(count).cloned().collect();
        let mut draft = json!({"toolNumber":self.request["toolNumber"],"name":self.request["name"],
            "needsAreaReview":self.batch.review,"parameters":self.pose_parameters()});
        if let Some(coolant) = self.request.get("coolant") {
            draft["coolant"] = coolant.clone();
        }
        let status = if results.is_empty() {
            "ui.savedPending"
        } else {
            "ui.saved"
        };
        let saved = self.saved.as_mut().ok_or("invalid")?;
        saved.list.save(&draft, results)?;
        self.clear_draft();
        self.status = self.label(status).into();
        Ok(())
    }

    // Parameters captured without a result still belong to the displayed pose.
    fn pose_parameters(&self) -> Value {
        let mut p = self.request["p"].clone();
        for (key, value) in self.applied["view"]["setup"]
            .as_object()
            .into_iter()
            .flatten()
        {
            p[key] = value.clone();
        }
        p["rotaryAngle"] = self.applied["view"]["angle"].clone();
        if p["rotarySides"].is_null() {
            let side = &self.applied["minimumSide"];
            p["rotarySides"] = json!({"left":side,"right":side});
        }
        p
    }

    fn repeat_saved(&mut self) -> Result<(), String> {
        let state = &self.request["state"];
        if state["editing"] == true || state["draft"] == true || self.working() {
            return Err("busy".into());
        }
        let saved = self.saved.as_mut().ok_or("invalid")?;
        let p = saved.list.source()?;
        let mut request = self.request.clone();
        request["action"] = json!("repeat");
        request["angle"] = p["rotaryAngle"].clone();
        request["p"] = p;
        let others = request["entries"].as_array_mut().ok_or("invalid")?;
        others.retain(|row| row["selected"] == false);
        for key in ["count", "pitch"] {
            request[key] = json!(number(&self.fields[key]).ok_or("invalid")?);
        }
        let reply = compare(request, || false)?;
        saved
            .list
            .repeat(reply["copies"].as_array().ok_or("invalid")?)?;
        saved.expanded = false;
        self.batch.invalidate();
        self.refresh_access();
        self.status = self.label("repeated").into();
        Ok(())
    }

    fn recalculate(&mut self) -> Result<(), String> {
        if self.working() {
            return Err("busy".into());
        }
        let saved = self.saved.as_mut().ok_or("invalid")?;
        let position = saved.list.recalculate()?;
        self.dispatch(position)
    }

    #[cfg(not(target_arch = "wasm32"))]
    fn dispatch(&mut self, mut position: Position) -> Result<(), String> {
        loop {
            let saved = self.saved.as_ref().ok_or("invalid")?;
            let request = saved.list.request(&position, &self.request);
            let reply = request.and_then(|request| compare(request, || false));
            match self.deliver(&position, reply)? {
                Some(next) => position = next,
                None => return Ok(()),
            }
        }
    }

    #[cfg(target_arch = "wasm32")]
    fn dispatch(&mut self, mut position: Position) -> Result<(), String> {
        let request = loop {
            let saved = self.saved.as_ref().ok_or("invalid")?;
            match saved.list.request(&position, &self.request) {
                Ok(request) => break request,
                // A row that waits for review fails alone. The others go on.
                Err(reason) => match self.deliver(&position, Err(reason))? {
                    Some(next) => position = next,
                    None => return Ok(()),
                },
            }
        };
        let (done, total) = position.progress();
        let at = format!("{}/{total}", done + 1);
        let name = position.name().to_owned();
        let saved = self.saved.as_mut().ok_or("invalid")?;
        saved.run = Some(position);
        self.batch.send(request);
        let text = self.label("ui.recalculating");
        self.status = text.replace("{at}", &at).replace("{name}", &name);
        Ok(())
    }

    /// The browser reply goes to the row that asked for it, or nowhere.
    #[cfg(target_arch = "wasm32")]
    pub(super) fn finish_row(&mut self, reply: Result<Value, String>) -> Result<(), String> {
        let saved = self.saved.as_mut().ok_or("REQUEST_EXPIRED")?;
        let position = saved.run.take().ok_or("REQUEST_EXPIRED")?;
        match self.deliver(&position, reply)? {
            Some(next) => self.dispatch(next),
            None => Ok(()),
        }
    }

    #[cfg(target_arch = "wasm32")]
    pub(super) fn recalculating(&self) -> bool {
        self.saved.as_ref().is_some_and(|s| s.run.is_some())
    }

    fn deliver(
        &mut self,
        position: &Position,
        reply: Result<Value, String>,
    ) -> Result<Option<Position>, String> {
        let result = reply
            .map(|mut value| value["results"][0].take())
            .map_err(|e| self.describe(&e));
        let saved = self.saved.as_mut().ok_or("invalid")?;
        match saved.list.finish(position, result)? {
            Progress::Next => Ok(saved.list.current()),
            Progress::Done { total, failures } => {
                if failures.is_empty() {
                    let text = self.label("ui.recalculated");
                    self.status = text.replace("{count}", &total.to_string());
                } else {
                    let text = self.label("ui.incomplete");
                    let told = |(name, note): &(String, String)| {
                        format!("{}: {}", self.operation_name(name), self.describe(note))
                    };
                    let detail = failures.iter().map(told).collect::<Vec<_>>().join(" | ");
                    self.failure = text.replace("{detail}", &detail);
                    self.status.clear();
                }
                Ok(None)
            }
        }
    }

    /// cancelProgramRecalculation. Completed rows keep their new toolpaths.
    #[cfg(target_arch = "wasm32")]
    pub(super) fn cancel_rows(&mut self) {
        self.batch.stop();
        if let Some(saved) = &mut self.saved {
            saved.run = None;
            if saved.list.cancel() {
                self.status = self.label("ui.cancelled").into();
            }
        }
    }

    fn row_title(&self, index: usize, input: &Value) -> String {
        let angle = display(&input["parameters"]["rotaryAngle"]);
        format!(
            "{}. {}{angle}° · {}",
            index + 1,
            self.axis(),
            self.row_name(input)
        )
    }

    // The default name is stored in Portuguese and translated on display.
    fn row_name<'a>(&self, input: &'a Value) -> &'a str {
        self.operation_name(input["name"].as_str().unwrap_or_default())
    }

    fn operation_name<'a>(&self, name: &'a str) -> &'a str {
        if name == "Furação" {
            self.label("ui.drilling")
        } else {
            name
        }
    }

    fn row_detail(&self, input: &Value, result: Option<&Value>) -> String {
        let p = &input["parameters"];
        let paths = result.and_then(|r| r["paths"].as_array()).map(Vec::len);
        let end = match paths {
            Some(n) => self.label("ui.passes").replace("{count}", &n.to_string()),
            None => self.label("ui.recalculateRow").into(),
        };
        let operation = self.label("ui.drilling");
        let tool = self.label("ui.drill");
        let diameter = display(&p["diameter"]);
        format!(
            "{operation} · T{} · {tool} Ø{diameter} · {end}",
            input["toolNumber"]
        )
    }

    pub(super) fn row_text(&self, key: &str) -> String {
        let Some(saved) = &self.saved else {
            return String::new();
        };
        let mut parts = key.splitn(3, '-').skip(1);
        let id = parts.next().and_then(|id| id.parse::<u64>().ok());
        let rows = saved.list.rows();
        let Some(index) = rows.iter().position(|r| r.input["id"].as_u64() == id) else {
            return String::new();
        };
        let row = &rows[index];
        match parts.next() {
            Some("title") => self.row_title(index, row.input),
            Some("detail") => self.row_detail(row.input, row.result),
            Some("state") => self.label(&format!("ui.{}", row.state.key())).into(),
            Some("reason") => row.reason.map(|r| self.describe(r)).unwrap_or_default(),
            _ => String::new(),
        }
    }

    fn turn_from_navigator(&mut self, angle: f64) -> Result<(), String> {
        let state = &self.request["state"];
        if self.working() || state["busy"] == true || state["pendingRotation"] == true {
            return Err("busy".into());
        }
        if state["editing"] == true || state["draft"] == true {
            return Err("editAngle".into());
        }
        if self.pending() {
            return Err("pending".into());
        }
        self.turn(Some(angle))?;
        let axis = self.axis();
        self.status = format!(
            "{} · {axis} {angle}°. {}",
            self.label("applied"),
            self.label("next")
        );
        Ok(())
    }

    pub(super) fn report(&mut self, result: Result<(), String>) {
        self.failure = result.err().unwrap_or_default();
    }

    pub(super) fn navigator(&mut self, ui: &mut Ui) {
        let current = self.applied["view"]["angle"].as_f64().unwrap_or(0.);
        ui.horizontal(|ui| {
            ui.strong(self.label("indexed"));
            ui.strong(format!("{} {current}°", self.axis()));
        });
        ui.horizontal(|ui| {
            for angle in [0., 90., 180., 270.] {
                let button = Button::new(format!("{angle}°")).selected(angle == current);
                let response = ui.add_enabled(self.travels(angle), button);
                if self.track(&format!("dock-{angle}"), &response) {
                    let result = self.turn_from_navigator(angle);
                    self.report(result);
                }
            }
        });
        ui.small(self.label("next"));
        ui.separator();
        let Some(saved) = &self.saved else {
            return;
        };
        let count = saved.list.rows().len();
        ui.horizontal(|ui| {
            ui.strong(self.label("ui.operations"));
            ui.label(count.to_string());
        });
        if count == 0 {
            return;
        }
        self.repeats(ui);
        ScrollArea::vertical()
            .max_height(440.)
            .show(ui, |ui| self.rows(ui));
        ui.separator();
        let waiting = |s: &Saved| s.list.rows().iter().any(|row| row.result.is_none());
        if self.saved.as_ref().is_some_and(waiting) {
            let recalculate = Button::new(self.label("ui.recalculate"));
            let free = !self.working() && self.request["state"]["pendingRotation"] != true;
            let response = ui.add_enabled(free, recalculate);
            if self.track("recalculate", &response) {
                let result = self.recalculate();
                if result.is_err() {
                    self.report(result);
                }
            }
        }
        #[cfg(target_arch = "wasm32")]
        if self.recalculating() {
            let cancel = ui.button(self.label("ui.cancelRecalculation"));
            if self.track("cancel-recalculation", &cancel) {
                self.cancel_rows();
            }
        }
    }

    fn repeats(&mut self, ui: &mut Ui) {
        let angle = display(&self.applied["view"]["angle"]);
        ui.strong(format!(
            "{} · {} {angle}°",
            self.label("applied"),
            self.axis()
        ));
        let expanded = self.saved.as_ref().is_some_and(|s| s.expanded);
        let open = ui.selectable_label(expanded, self.label("repeat"));
        if self.track("repeats", &open) {
            if let Some(saved) = &mut self.saved {
                saved.expanded = !expanded;
            }
        }
        if !expanded {
            return;
        }
        ui.horizontal_wrapped(|ui| {
            self.numeric(ui, "count");
            self.numeric(ui, "pitch");
            let repeat = ui.button(self.label("repeat"));
            if self.track("repeat", &repeat) {
                let result = self.repeat_saved();
                self.report(result);
            }
        });
        ui.small(self.label("only"));
    }

    fn rows(&mut self, ui: &mut Ui) {
        let Some(saved) = &self.saved else {
            return;
        };
        let highlight = saved.list.highlight();
        let rows: Vec<_> = saved
            .list
            .rows()
            .iter()
            .enumerate()
            .map(|(i, row)| {
                let id = row.input["id"].as_u64().unwrap_or(0);
                let key = row.state.key();
                let state = format!("{} {}", icon(key), self.label(&format!("ui.{key}")));
                let reason = row.reason.map(|r| self.describe(r)).unwrap_or_default();
                let waiting = row.result.is_none();
                let title = self.row_title(i, row.input);
                let detail = self.row_detail(row.input, row.result);
                (
                    id,
                    row.input["selected"] != false,
                    title,
                    detail,
                    state,
                    reason,
                    waiting,
                )
            })
            .collect();
        let working = self.working();
        for (id, mut selected, title, detail, state, reason, waiting) in rows {
            ui.push_id(id, |ui| {
                ui.horizontal(|ui| {
                    let choice =
                        ui.add_enabled(!working, egui::Checkbox::without_text(&mut selected));
                    self.track(&format!("select-{id}"), &choice);
                    if choice.changed() {
                        let result = self.saved.as_mut().map(|s| s.list.select(id, selected));
                        self.refresh_access();
                        self.report(result.unwrap_or(Ok(())));
                    }
                    let _ = ui.selectable_label(highlight == Some(id), title);
                });
                ui.small(detail);
                ui.small(state).on_hover_text(reason);
                if waiting {
                    ui.small(self.label("ui.awaiting"));
                }
                let end = egui::Layout::right_to_left(egui::Align::Center);
                let size = egui::vec2(ui.available_width(), ui.spacing().interact_size.y);
                ui.allocate_ui_with_layout(size, end, |ui| {
                    let remove = ui.add_enabled(!working, Button::new("×"));
                    if self.track(&format!("delete-{id}"), &remove) {
                        let result = self.saved.as_mut().map(|s| s.list.remove(id));
                        self.refresh_access();
                        self.report(result.unwrap_or(Ok(())));
                        self.status = self.label("ui.removed").into();
                    }
                });
            });
        }
    }

    pub(super) fn add_control(&mut self, ui: &mut Ui) {
        let state = &self.request["state"];
        let available = self.batch.results().is_some() || state["draft"] == true;
        let enabled = available && !self.working() && state["pendingRotation"] != true;
        let add = ui.add_enabled(enabled, Button::new(self.add_label()));
        if self.track("save", &add) {
            let result = self.add();
            self.report(result);
        }
    }
}
