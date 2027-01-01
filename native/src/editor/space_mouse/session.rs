//! Session and focus from src/ui/spacemouse.js. The host executes effects,
//! retains the matching identity on callbacks and supplies current UI state.
//! No transport, browser permissions or access to the user's storage here.
use super::data;
use crate::editor::commands::Ticket;

/// App.js canNavigate and the visibility/focus conditions of spacemouse.js.
/// A host may forward events only from its current ready client.
#[derive(Default, Clone, Copy)]
pub struct Focus {
    pub current: bool,
    pub ready: bool,
    pub focused: bool,
    pub document_focused: bool,
    pub hidden: bool,
    pub writing: bool,
    pub startup: bool,
    pub project_busy: bool,
    pub picking_area: bool,
    pub picking_tabs: bool,
    pub picking_zero: bool,
    pub dialog: bool,
}

impl Focus {
    pub fn available(&self) -> bool {
        self.current
            && self.ready
            && self.focused
            && self.document_focused
            && !(self.hidden
                || self.writing
                || self.startup
                || self.project_busy
                || self.picking_area
                || self.picking_tabs
                || self.picking_zero
                || self.dialog)
    }
}

#[derive(Clone, Debug)]
pub struct Id(Ticket);

impl Id {
    pub(super) fn issue() -> Self {
        Self(Ticket::issue())
    }
    pub fn matches(&self, other: &Self) -> bool {
        self.0.matches(&other.0)
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Failure {
    Frame,
    Create,
    Lost,
    Timeout,
    Refused,
    Transport,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
    Unsupported,
    Initial,
    Disconnected,
    Connecting,
    Connected,
    Motion,
    Error(Failure),
}

impl Status {
    pub fn name(self) -> &'static str {
        match self {
            Self::Initial | Self::Disconnected => "disconnected",
            Self::Connecting => "connecting",
            Self::Connected | Self::Motion => "connected",
            Self::Error(_) => "error",
            Self::Unsupported => "unsupported",
        }
    }
    pub fn connected(self) -> bool {
        matches!(self, Self::Connected | Self::Motion)
    }
    pub fn busy(self) -> bool {
        self.connected() || self == Self::Connecting
    }
    pub fn key(self) -> &'static str {
        match self {
            Self::Unsupported=>"SpaceMouse indisponível nesta página.",
            Self::Initial=>"SpaceMouse desconectado. Clique em Conectar para usar o 3DxWare.",
            Self::Disconnected=>"SpaceMouse desconectado.",
            Self::Connecting=>"Conectando ao 3DxWare local… Autorize o acesso à rede local se o navegador solicitar.",
            Self::Connected=>concat!("Serviço 3DxWare conectado. Aguardando movimento do dispositivo; ",
                "a presença física ainda não foi confirmada."),
            Self::Motion=>"Movimento recebido do SpaceMouse. Velocidade e eixos seguem as configurações do driver.",
            Self::Error(e)=>match e {
                Failure::Frame=>"A vista 3D ainda não está pronta para o SpaceMouse.",
                Failure::Create=>"Não foi possível iniciar a navegação do 3DxWare. Atualize o driver e tente novamente.",
                Failure::Lost=>"A conexão com o 3DxWare foi encerrada. Clique em Conectar para tentar novamente.",
                Failure::Timeout=>concat!("Não foi possível conectar ao 3DxWare. Verifique se o driver 10.8.12 ",
                    "ou superior está em execução e se o navegador permite acesso à rede local."),
                Failure::Refused=>concat!("O navegador não conseguiu iniciar a conexão local com o 3DxWare. ",
                    "Confira as permissões e tente novamente."),
                Failure::Transport=>"Não foi possível conectar ao 3DxWare. Verifique o driver e a permissão de acesso à rede local.",
            },
        }
    }
}

pub struct Preflight<'a> {
    pub matrix: &'a [f64],
    pub view: &'a [f64],
    pub model: &'a [f64],
}
impl Preflight<'_> {
    fn valid(&self) -> bool {
        data::matrix(self.matrix)
            && data::bounds(self.view, true)
            && data::bounds(self.model, false)
    }
}

#[derive(Debug)]
pub enum Effect {
    Connect(Id, f64),
    ClearTimeout(Id),
    Create(Id),
    Focus(Id),
    Blur(Id),
    Delete(Id),
    Close(Id),
    Moving(bool),
    PivotVisible(bool),
}

#[derive(Debug, Clone, Copy)]
pub enum Callback {
    Opened,
    Created,
    Failed(Failure),
    Start,
    Stop,
    Moving(bool),
    PivotVisible(bool),
}

pub struct Session {
    available: bool,
    current: Option<Id>,
    status: Status,
    timeout: f64,
    moving: bool,
    disposed: bool,
    focus: Focus,
    effects: Vec<Effect>,
}

impl Session {
    pub fn new(available: bool, timeout: f64, focus: Focus) -> Self {
        let mut focus = focus;
        focus.focused = focus.document_focused;
        Self {
            available,
            current: None,
            disposed: false,
            moving: false,
            focus,
            status: if available {
                Status::Initial
            } else {
                Status::Unsupported
            },
            timeout: if timeout.is_finite() {
                timeout.clamp(1000., 60000.)
            } else {
                15000.
            },
            effects: Vec::new(),
        }
    }

    pub fn status(&self) -> Status {
        self.status
    }
    pub fn effects(&mut self) -> Vec<Effect> {
        std::mem::take(&mut self.effects)
    }

    pub fn gate(&self, id: &Id) -> Focus {
        Focus {
            current: !self.disposed
                && self
                    .current
                    .as_ref()
                    .is_some_and(|active| active.matches(id)),
            ready: self.status.connected(),
            ..self.focus
        }
    }

    fn stop(&mut self) {
        if std::mem::take(&mut self.moving) {
            self.effects.push(Effect::Moving(false));
        }
        self.effects.push(Effect::PivotVisible(false));
    }
    fn close(&mut self, id: Id) {
        self.effects.push(Effect::Blur(id.clone()));
        self.effects.push(Effect::Delete(id.clone()));
        self.effects.push(Effect::Close(id));
    }
    fn end(&mut self, next: Status) {
        self.stop();
        if let Some(id) = self.current.take() {
            if self.status == Status::Connecting {
                self.effects.push(Effect::ClearTimeout(id.clone()));
            }
            self.close(id);
        }
        self.status = next;
    }
    pub fn disconnect(&mut self) {
        self.end(if self.available {
            Status::Disconnected
        } else {
            Status::Unsupported
        });
    }
    pub fn destroy(&mut self) {
        if !self.disposed {
            self.disconnect();
        }
        self.disposed = true;
    }

    pub fn connect(&mut self, frame: Preflight<'_>) {
        if self.disposed || !self.available || self.status.busy() {
            return;
        }
        if !frame.valid() {
            self.status = Status::Error(Failure::Frame);
            return;
        }
        let id = Id::issue();
        self.status = Status::Connecting;
        self.current = Some(id.clone());
        self.effects.push(Effect::Connect(id, self.timeout));
    }

    /// None means refresh an editor or dialog change without a new focus event.
    pub fn refresh(&mut self, context: Focus, focused: Option<bool>) {
        self.focus = Focus {
            focused: focused
                .map(|received| received && context.document_focused)
                .unwrap_or(self.focus.focused),
            ..context
        };
        if !self.status.connected() {
            return;
        }
        let Some(id) = self.current.clone() else {
            return;
        };
        if self.gate(&id).available() {
            self.effects.push(Effect::Focus(id));
        } else {
            self.stop();
            self.effects.push(Effect::Blur(id));
        }
    }

    pub fn callback(&mut self, id: &Id, callback: Callback) {
        let gate = self.gate(id);
        if !gate.current {
            if matches!(callback, Callback::Opened | Callback::Created) {
                self.close(id.clone());
            }
            return;
        }
        match callback {
            Callback::Opened => self.effects.push(Effect::Create(id.clone())),
            Callback::Created => {
                if self.status == Status::Connecting {
                    self.effects.push(Effect::ClearTimeout(id.clone()));
                }
                self.status = Status::Connected;
                self.refresh(self.focus, Some(self.focus.document_focused));
            }
            Callback::Failed(err) => self.end(Status::Error(err)),
            Callback::Start | Callback::Moving(true) if gate.available() => {
                if matches!(callback, Callback::Start) {
                    self.status = Status::Motion;
                }
                self.moving = true;
                self.effects.push(Effect::Moving(true));
            }
            Callback::Stop | Callback::Moving(_) => self.stop(),
            Callback::PivotVisible(value) => self
                .effects
                .push(Effect::PivotVisible(value && gate.available())),
            Callback::Start => (),
        }
    }
}
