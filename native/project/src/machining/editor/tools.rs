//! The dropdown holds the record it displayed and the identity of its draft.
//! Neither a selected ID nor an option is serialized into a worker command.
use super::*;
use crate::tooling::Library;

pub struct ToolOption {
    ticket: Ticket,
    shown: Value,
    pub label: String,
}

impl ToolOption {
    pub fn id(&self) -> &str {
        self.shown["id"].as_str().unwrap()
    }
    pub fn flat(&self) -> bool {
        self.shown["tool"] == "flat"
    }
}

impl Editor {
    fn listed(&self, tool: &Value) -> bool {
        if self.setting("operation") == Some("photo") {
            return false;
        }
        let model = &self.source["model"];
        let assembly =
            model.get("assemblyParts").is_some() || model.get("assemblyIssues").is_some();
        self.parameters()
            .is_some_and(|p| Library::listed(tool, p, assembly))
    }

    pub fn tool_options(&self, library: &Library) -> Vec<ToolOption> {
        let Some(ticket) = self.program.editor_ticket() else {
            return vec![];
        };
        let mut rows: Vec<_> = library.tools().iter().filter(|t| self.listed(t)).collect();
        rows.sort_by_key(|t| t["toolNumber"].as_f64().unwrap() as u16);
        rows.into_iter()
            .map(|t| ToolOption {
                ticket: ticket.clone(),
                shown: t.clone(),
                label: Library::option_label(t, self.language),
            })
            .collect()
    }

    pub fn tool_number(&self) -> Option<u64> {
        if !self.number_complete() {
            return None;
        }
        self.program.active()?["toolNumber"].as_u64()
    }

    // Sole dispatch from the operator's Apply button, never from a refresh.
    pub fn apply_tool(&mut self, library: &Library, option: &ToolOption) -> Result<(), String> {
        if !self.listed(&option.shown) {
            return Err("Ferramenta incompatível com esta operação ou montagem.".into());
        }
        self.program.use_tool(&option.ticket, library, &option.shown, true)
            .map_err(|err| match err {
                Refusal::Tool(s) if s == "Ferramenta incompatível com esta operação ou montagem."
                    && !(self.setting("operation") == Some("profile2d") && self.setting("profilePassMode") == Some("vertical"))
                    && matches!(option.shown["tool"].as_str(), Some("ball" | "tapered-ball"))
                    && matches!(self.setting("operation"), Some("face" | "contours2d" | "adaptive3d" | "adaptive2d" | "profile2d"))
                    => "Fresa incompatível. Use uma fresa de topo reto ou outro perfil compatível com esta operação.".into(),
                Refusal::Tool(s) => s,
                other => message(self.language, other),
            })?;
        self.number_replaced();
        self.executor.cancel();
        Ok(())
    }
}
