//! In-memory platform for differential tests. No SDK, storage, network or device access.
mod resume;
use oficina_parity::editor::{
    preferences::Language,
    space_mouse::{
        automatic::{Action, Controller, Permission, KEY, RETRY_MS},
        data::IDENTITY,
        session::{Callback, Effect, Failure, Focus, Id, Preflight, Session},
    },
};
use oficina_project_probe::machining::{json, read_input, Value};
use oficina_ui::space_mouse::{labels, Action as Click, Panel as Settings};
type Checked<T> = Result<T, &'static str>;
const BAD: &str = "invalid device probe event";

fn frame(failure: Option<&str>) -> Preflight<'static> {
    Preflight {
        matrix: if failure == Some("frame") {
            &[]
        } else {
            &IDENTITY
        },
        view: &[-20., -15., -100., 20., 15., 100.],
        model: &[0., 0., -10., 12., 9., 0.],
    }
}

pub struct Panel {
    ui: Settings,
    lang: oficina_ui::localization::Language,
    control: Controller,
    context: Focus,
    ready: bool,
    permission: Permission,
    failure: Option<String>,
    sessions: Vec<Id>,
    stored: Option<String>,
    retry: Option<Id>,
    timeout: Option<f64>,
    moves: usize,
    focus: usize,
    blur: usize,
    closed: usize,
    created: usize,
    licenses: usize,
}

impl Panel {
    pub fn new(data: &Value, code: &str) -> Checked<Self> {
        let flag = |key: &str| data[key].as_bool().ok_or(BAD);
        let context = Focus {
            document_focused: true,
            ..Default::default()
        };
        let session = Session::new(
            flag("available")?,
            data["timeout"].as_f64().ok_or(BAD)?,
            context,
        );
        let pref = data["pref"].as_str();
        let permission = match data["permission"].as_str().ok_or(BAD)? {
            "granted" => Permission::Granted,
            "denied" => Permission::Denied,
            "prompt" => Permission::Prompt,
            "unsupported" => Permission::Unsupported,
            _ => return Err(BAD),
        };
        Ok(Self {
            ui: Settings::default(),
            lang: Language::parse(code).ok_or(BAD)?.into(),
            control: Controller::new(session, flag("desktop")?, pref),
            context,
            ready: flag("ready")?,
            permission,
            failure: data["failure"].as_str().map(str::to_string),
            sessions: vec![],
            stored: pref.map(str::to_string),
            retry: None,
            timeout: None,
            moves: 0,
            focus: 0,
            blur: 0,
            closed: 0,
            created: 0,
            licenses: 0,
        })
    }

    fn drain(&mut self) {
        loop {
            let actions = self.control.actions();
            if actions.is_empty() {
                break;
            }
            for action in actions {
                match action {
                    Action::Inspect(id) => self.control.resolve(
                        &id,
                        Some(self.permission),
                        frame(self.failure.as_deref()),
                    ),
                    Action::Deferred(id) => {
                        self.control
                            .resolve(&id, None, frame(self.failure.as_deref()))
                    }
                    Action::Preference(value) => {
                        assert_eq!(KEY, "oficina-cam.spacemouse-auto.v1");
                        self.stored = Some(value.to_string());
                    }
                    Action::Schedule(id) => {
                        assert_eq!(RETRY_MS, 1000);
                        assert!(self.retry.replace(id).is_none());
                    }
                    Action::Cancel(id) => assert!(self.retry.take().unwrap().matches(&id)),
                    Action::Driver(effect) => match effect {
                        Effect::Connect(id, ms) => {
                            self.sessions.push(id.clone());
                            assert!(self.timeout.replace(ms).is_none());
                            match self.failure.as_deref() {
                                Some("zero") => self
                                    .control
                                    .callback(&id, Callback::Failed(Failure::Refused)),
                                Some("throw") => self
                                    .control
                                    .callback(&id, Callback::Failed(Failure::Transport)),
                                _ => (),
                            }
                        }
                        Effect::ClearTimeout(id) => {
                            assert!(self.sessions.last().unwrap().matches(&id));
                            assert!(self.timeout.take().is_some());
                        }
                        Effect::Create(id) => {
                            self.created += 1;
                            if self.failure.as_deref() == Some("createFail") {
                                self.control
                                    .callback(&id, Callback::Failed(Failure::Create));
                            }
                        }
                        Effect::Blur(_) => self.blur += 1,
                        Effect::Focus(_) => self.focus += 1,
                        Effect::Close(_) => self.closed += 1,
                        Effect::Moving(true) => self.moves += 1,
                        Effect::Delete(_) | Effect::Moving(false) | Effect::PivotVisible(_) => (),
                    },
                }
            }
        }
    }

    fn snapshot(&self) -> Value {
        let c = &self.control;
        let s = c.status();
        json!({"state":s.name(),"message":s.key(),"enabled":c.enabled(),"manual":c.manual(),"stored":self.stored,
            "attempts":self.sessions.len(),"timeout":self.timeout,"retry":self.retry.is_some(),
            "moves":self.moves,"focus":self.focus,"blur":self.blur,"closed":self.closed,"created":self.created})
    }

    pub fn event(&mut self, value: &Value) -> Checked<Value> {
        // The isolated test can start a new case, given only its original inputs.
        if let Some(input) = value.get("case") {
            let mut panel = Self::new(input, Language::from(self.lang).code())?;
            for step in input["events"].as_array().ok_or(BAD)? {
                if !step.is_string() {
                    return Err(BAD);
                }
                panel.event(step)?;
            }
            *self = panel;
            return Ok(self.snapshot());
        }
        let key = value.as_str().ok_or(BAD)?;
        let c = &mut self.control;
        match key {
            "start" | "startOff" | "startClose" => {
                c.start(self.ready);
                if key == "startOff" {
                    c.set_enabled(false, self.ready);
                }
                if key == "startClose" {
                    c.destroy();
                }
            }
            "connect" => c.connect(frame(self.failure.as_deref())),
            "disconnect" => c.disconnect(),
            "on" | "off" => c.set_enabled(key == "on", self.ready),
            "online" => c.automatic(self.ready),
            "earlyFocus" => {
                self.context.document_focused = false;
                c.refresh(self.context, Some(true));
                c.automatic(self.ready);
            }
            "documentReady" => {
                self.context.document_focused = true;
                c.refresh(self.context, None);
            }
            "focus" | "blur" => {
                c.refresh(self.context, Some(key == "focus"));
                if key == "focus" {
                    c.automatic(self.ready);
                }
            }
            "hide" | "show" => {
                self.context.hidden = key == "hide";
                c.refresh(self.context, Some(!self.context.hidden));
            }
            "modal" | "allow" => {
                self.context.dialog = key == "modal";
                c.refresh(self.context, None);
            }
            "ready" => self.ready = true,
            "grant" | "deny" => {
                self.permission = if key == "grant" {
                    Permission::Granted
                } else {
                    Permission::Denied
                };
                c.permission_changed(self.permission, self.ready);
            }
            "pagehide" => c.destroy(),
            "retry" => c.retry(&self.retry.take().ok_or(BAD)?, self.ready),
            "timeout" => c.timeout(self.sessions.last().ok_or(BAD)?),
            _ => {
                let id = self
                    .sessions
                    .iter()
                    .rev()
                    .nth(usize::from(key.starts_with("stale")))
                    .ok_or(BAD)?;
                let which = match key {
                    "opened" => Callback::Opened,
                    "created" | "staleCreated" => Callback::Created,
                    "move" | "staleMove" => Callback::Start,
                    "lost" => Callback::Failed(Failure::Lost),
                    _ => return Err(BAD),
                };
                c.callback(id, which);
            }
        }
        self.drain();
        Ok(self.snapshot())
    }
    pub fn ui(&mut self, ui: &mut egui::Ui) {
        let c = &mut self.control;
        let s = c.status();
        if let Some(click) = self
            .ui
            .ui(ui, self.lang, c.enabled(), s.busy(), s.key(), c.manual())
        {
            match click {
                Click::Automatic(on) => c.set_enabled(on, self.ready),
                Click::Connect => c.connect(frame(self.failure.as_deref())),
                Click::Disconnect => c.disconnect(),
                Click::License => self.licenses += 1,
            }
            self.drain();
            ui.ctx().request_repaint();
        }
    }
    pub fn target(&self, key: &str) -> Option<egui::Pos2> {
        self.ui.target(key)
    }
    pub fn screen(&self) -> Value {
        let pos = |key| self.target(key).map(|p| [p.x, p.y]);
        let (text, notice) = self.ui.announcements();
        json!({"labels":labels(self.lang),"text":text,"notice":notice,
            "snapshot":self.snapshot(),"credits":self.ui.credits(),"licenses":self.licenses,
            "targets":{"auto":pos("auto"),"connect":pos("connect"),"disconnect":pos("disconnect"),
                "credits":pos("credits"),"license":pos("license")}})
    }
}

pub fn replay(bytes: &[u8]) -> Checked<String> {
    let data = read_input(bytes).map_err(|_| BAD)?;
    if data["view"].is_array() {
        return resume::run(&data);
    }
    let mut panel = Panel::new(&data, "pt")?;
    let mut states = vec![panel.snapshot()];
    for event in data["events"].as_array().ok_or(BAD)? {
        states.push(panel.event(event)?);
    }
    Ok(Value::Array(states).to_string())
}
