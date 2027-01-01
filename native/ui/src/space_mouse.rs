//! SpaceMouse settings from src/app/app.js::initSpaceMouseControls.
//! The host owns the connection, preference store and bundled license.
use crate::localization::Language;
use egui::{accesskit::Live, Button, Pos2, Response, Role, Ui};
use std::collections::BTreeMap;

const ATTRIBUTION: &str = concat!(
    "3D input device development tools and related technology are provided under license from 3Dconnexion. ",
    "© 3Dconnexion 1992 - 2025. All rights reserved."
);

fn messages(lang: Language) -> [&'static str; 11] {
    [
        lang.text("Mouse espacial"),
        lang.text(concat!(
            "Conecte seu SpaceMouse Compact e mantenha o driver 3DxWare em execução. ",
            "No Windows, use a versão 10.8.12 ou mais recente."
        )),
        lang.text("Conectar automaticamente"),
        lang.text("Use Conectar para autorizar o serviço local neste navegador."),
        lang.text("Conectar SpaceMouse"),
        lang.text("Desconectar"),
        lang.text(concat!(
            "Os seis eixos controlam a câmera, sem alterar a orientação de usinagem. ",
            "Desconectar desativa a conexão automática até você ligá-la novamente."
        )),
        lang.text(concat!(
            "A conexão usa o serviço local do 3DxWare. Se o navegador pedir acesso à rede local, ",
            "ele será necessário para falar com o driver deste computador."
        )),
        lang.text("Créditos e licença"),
        ATTRIBUTION,
        lang.text("Licença do SDK 3Dconnexion e dependências"),
    ]
}

/// All fixed text in source order, including the conditional notice and credits.
pub fn labels(lang: Language) -> Vec<&'static str> {
    messages(lang).to_vec()
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Action {
    Automatic(bool),
    Connect,
    Disconnect,
    License,
}

#[derive(Default)]
pub struct Panel {
    credits: bool,
    status: &'static str,
    notice: Option<&'static str>,
    targets: BTreeMap<&'static str, Pos2>,
}

fn announce(ui: &mut Ui, text: &str) {
    let response = ui.label(text);
    ui.ctx().accesskit_node_builder(response.id, |node| {
        node.set_role(Role::Status);
        node.set_live(Live::Polite);
    });
}

impl Panel {
    pub fn announcements(&self) -> (&'static str, Option<&'static str>) {
        (self.status, self.notice)
    }

    pub fn credits(&self) -> bool {
        self.credits
    }

    pub fn target(&self, key: &str) -> Option<Pos2> {
        self.targets.get(key).copied()
    }

    fn clicked(&mut self, key: &'static str, response: &Response) -> bool {
        if response.enabled() {
            self.targets.insert(key, response.rect.center());
        }
        response.clicked()
    }

    /// `busy` covers both connecting and connected, as in onStatus.
    pub fn ui(
        &mut self,
        ui: &mut Ui,
        lang: Language,
        enabled: bool,
        busy: bool,
        status: &'static str,
        manual: bool,
    ) -> Option<Action> {
        self.targets.clear();
        let [title, intro, auto, notice, connect, disconnect, axes, network, credits, attribution, license] =
            messages(lang);
        let mut action = None;
        let heading = ui.heading(title);
        ui.ctx()
            .accesskit_node_builder(heading.id, |node| node.set_level(3));
        ui.label(intro);
        let mut checked = enabled;
        let toggle = ui.checkbox(&mut checked, auto);
        if self.clicked("auto", &toggle) {
            action = Some(Action::Automatic(checked));
        }
        self.status = lang.text(status);
        self.notice = manual.then_some(notice);
        announce(ui, self.status);
        if let Some(notice) = self.notice {
            announce(ui, notice);
        }
        ui.horizontal_wrapped(|ui| {
            if self.clicked("connect", &ui.add_enabled(!busy, Button::new(connect))) {
                action = Some(Action::Connect);
            }
            if self.clicked("disconnect", &ui.add_enabled(busy, Button::new(disconnect))) {
                action = Some(Action::Disconnect);
            }
        });
        ui.label(axes);
        ui.label(network);
        let summary = ui.toggle_value(&mut self.credits, credits);
        self.clicked("credits", &summary);
        ui.ctx().accesskit_node_builder(summary.id, |node| {
            node.set_role(Role::DisclosureTriangle);
            node.set_expanded(self.credits);
        });
        if self.credits {
            ui.label(attribution);
            if self.clicked("license", &ui.link(license)) {
                action = Some(Action::License);
            }
        }
        action
    }
}
