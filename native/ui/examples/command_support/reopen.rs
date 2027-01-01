//! A fresh fileless session in the shared command host. Restrict admission
//! to the frozen, one-operation XYZ sample. No NC, handles or machine services.
mod observation;
use super::{canvas::Canvas, operation::Operation};
use egui::{Context, Ui};
use oficina_project_probe::face_host::FaceSession;
use oficina_ui::{
    localization::Language,
    operation_status,
    project_reopen::{
        dialog::{Content, Dialog},
        Entry, Navigator,
    },
    tablet_tree::Contents,
    workspace::{self, Stage},
};

struct Document {
    face: FaceSession,
    session: u32,
}

pub struct Flow {
    source: Operation,
    tablet: bool,
    ctx: Option<Context>,
    selecting: bool,
    document: Option<Document>,
    version: u32,
    inspector: Navigator,
    dialog: Dialog,
    completed: bool,
    clear_focus: bool,
    projection: Option<(f32, f32, u32)>,
    observation: observation::Sample,
    failure: Option<String>,
}

impl Flow {
    pub(super) fn new(source: Operation, tablet: bool) -> Self {
        Self {
            source,
            tablet,
            ctx: None,
            selecting: false,
            document: None,
            version: 2,
            inspector: Default::default(),
            dialog: Default::default(),
            completed: false,
            clear_focus: false,
            projection: None,
            observation: Default::default(),
            failure: None,
        }
    }
    pub fn phase(&self) -> &'static str {
        if self.failure.is_some() {
            return "failed";
        }
        if self.selecting {
            return "chooser";
        }
        match &self.document {
            None => "clean",
            Some(d) if d.face.result().is_none() => "opened",
            Some(_) if self.completed => "done",
            Some(_) => "returned",
        }
    }

    pub fn cancel(&mut self) {
        self.selecting = false;
        if let Some(ctx) = &self.ctx {
            ctx.request_repaint();
        }
    }

    /// A picker response can be consumed once, after a real activation.
    pub fn file(&mut self, bytes: &[u8]) -> Result<(), String> {
        if !self.selecting || self.document.is_some() {
            return Err("no pending first open".into());
        }
        self.cancel();
        let pending = self
            .source
            .source
            .reopen(bytes)
            .map_err(|e| format!("{e:?}"))?;
        let info = pending.saved_face().map_err(|e| format!("{e:?}"))?;
        self.source.identity.title = format!("{} · {}", info.project, info.model);
        self.document = Some(Document {
            face: FaceSession::open(pending).map_err(|e| format!("{e:?}"))?,
            session: 1,
        });
        // Leave the previous editor and install the new project. No previous
        // calculation can become valid merely by opening a saved operation.
        self.version += 2;
        self.clear_focus = true;
        Ok(())
    }

    fn calculate(&mut self) -> Result<(), String> {
        let doc = self.document.as_mut().ok_or("no open project")?;
        if self.selecting || doc.face.result().is_some() {
            return Err("not pending".into());
        }
        doc.face.calculate().map_err(|e| format!("{e:?}"))?;
        self.version += 1;
        self.completed = true;
        Ok(())
    }

    pub fn bytes(&self) -> Vec<u8> {
        self.document
            .as_ref()
            .map_or_else(Vec::new, |d| d.face.bytes().expect("qualified input"))
    }

    /// Read-only projection for the output inspector. Its service is outside this host.
    pub fn selection(&self) -> String {
        let Some(doc) = self.document.as_ref() else {
            return String::new();
        };
        let face = &doc.face;
        let l = Language::Pt;
        let count = l.selected_operations(1, Some(1));
        let summary = if !face.selected() {
            l.text("Nenhuma operação selecionada. Marque as caixas na árvore para simular ou exportar.").to_owned()
        } else if !face.eligible() {
            let pending = l.text(
                "percurso(s) pendente(s). Recalcule as selecionadas antes de simular ou exportar.",
            );
            format!("{count} · 1 {pending}")
        } else {
            let changes = l.text("troca(s) manual(is) · retração comum Z");
            let note = l
                .text("Somente as operações marcadas entram no arquivo final, na ordem da árvore.");
            format!("{count} · 0 {changes}{:.3} (G54). {note}", face.safe_z())
        };
        format!(
            "{}|{}|{}|{}|{}|{}|{}|{}",
            face.selected(),
            face.revision(),
            self.version,
            face.highlighted(),
            face.state(),
            face.eligible(),
            face.result().is_some(),
            summary
        )
    }

    pub fn preview(&self) -> Vec<u8> {
        self.document
            .as_ref()
            .and_then(|d| d.face.visible())
            .map_or_else(Vec::new, |v| {
                super::face::transfer(&v.drawing).expect("validated preview")
            })
    }

    /// Returns one platform request, never polls the system picker.
    pub(super) fn show(&mut self, ui: &mut Ui, canvas: &mut Canvas) -> bool {
        match self.frame(ui, canvas) {
            Ok(request) => request,
            Err(e) => {
                canvas.clear();
                self.failure = Some(e);
                false
            }
        }
    }

    fn frame(&mut self, ui: &mut Ui, canvas: &mut Canvas) -> Result<bool, String> {
        if self.failure.is_some() {
            return Ok(false);
        }
        self.ctx.get_or_insert_with(|| ui.ctx().clone());
        if std::mem::take(&mut self.clear_focus) {
            ui.memory_mut(|m| {
                if let Some(id) = m.focused() {
                    m.surrender_focus(id);
                }
            });
        }
        let l = Language::Pt;
        let t = self.tablet;
        let screen = ui.ctx().content_rect();
        let doc = self.document.as_ref();
        let info = doc
            .map(|d| d.face.saved_face())
            .transpose()
            .map_err(|e| format!("{e:?}"))?;
        let result = doc.and_then(|d| d.face.result());
        let estimate = result.map(|v| v.estimate);
        let duration = estimate.map(|e| e.seconds);
        let project = info
            .as_ref()
            .map_or_else(|| l.text("Projeto CAM"), |i| i.project);
        let (status,message)=match (doc,estimate) {
            (None,_)=>(
                l.text("Modelo de exemplo pronto. Revise os parâmetros e calcule o percurso.").to_owned(),
                l.text("Projeto sem arquivo. Use Salvar projeto quando quiser guardar este trabalho.")),
            (Some(_),None)=>(
                l.text("Projeto aberto em uma aba independente. Recalcule as operações para simular ou exportar.").to_owned(),
                l.text("Projeto aberto. Recuperação local automática ativa; este navegador atualiza o arquivo somente ao usar Salvar projeto.")),
            (Some(_),Some(_))=>(l.recalculation_done_status(1),l.text("Alterações pendentes · salvamento automático em instantes.")),
        };
        let total = if doc.is_some() {
            l.face_reopen_total(duration, u32::from(estimate.is_none()))
        } else {
            String::new()
        };
        let entry = info.as_ref().map(|i| Entry {
            title: l.face_reopen_title(1),
            detail: l.face_reopen_detail(
                i.tool as u32,
                &i.diameter.to_string(),
                estimate.map(|e| e.passes as u32),
            ),
            badge: l.text(if estimate.is_some() {
                "Calculada"
            } else {
                "Falta calcular"
            }),
            timing: l.face_reopen_timing(duration),
            pending: result.is_none(),
            selected: doc.is_some_and(|d| d.face.selected()),
            highlighted: doc.is_some_and(|d| d.face.highlighted()),
        });
        workspace::draw(ui, t, &self.source.identity, Stage::Closed);
        oficina_ui::project_reopen::current_tab(
            ui,
            t,
            project,
            doc.is_some_and(|d| d.face.revision() != 0),
        );
        let left = self.inspector.width(t, screen.width());
        let key = (left, screen.width(), self.version);
        if self.projection != Some(key) {
            let diameter = info.as_ref().map_or(4., |f| f.diameter);
            let visible = doc.and_then(|d| d.face.visible());
            canvas.reopened_view(ui.ctx(), left, diameter, visible.map(|v| &v.drawing))?;
            self.projection = Some(key);
        }
        canvas.show(ui);
        self.source.show_dimensions(ui, t, canvas.bounds());
        let data = Contents {
            project,
            unit: &self.source.identity.units,
            configuration: l.text("Configuração 1"),
            offset: "G54",
            post: &self.source.identity.processor,
            model: &self.source.identity.name,
            operations: usize::from(info.is_some()),
            draft: None,
            file_status: message,
        };
        let tree = self.inspector.show(ui, t, l, &data, entry.as_ref());
        let count = l.recalculation_count(1, 1);
        let label = l.recalculation_done_label(1, 1);
        let dialog = self.dialog.show(
            ui.ctx(),
            screen,
            t,
            l,
            self.completed.then_some(Content {
                count: &count,
                status: &label,
                progress: 1.,
            }),
        );
        operation_status::show(ui, t, &status, &total);
        let text = observation::labels(
            l,
            &data,
            entry.as_ref(),
            &tree,
            &dialog,
            &status,
            &count,
            &label,
            &total,
        );
        self.observation = self.sample(&tree, &dialog, canvas.bounds(), text);
        if dialog.close {
            self.completed = false;
            self.inspector.restore_focus();
            ui.ctx().request_repaint();
        } else if tree.open && !self.selecting && self.document.is_none() {
            self.selecting = true;
            return Ok(true);
        } else if tree.toggle && !self.selecting && !self.completed {
            if let Some(doc) = self.document.as_mut() {
                doc.face
                    .select(!doc.face.selected())
                    .map_err(|e| format!("{e:?}"))?;
                self.projection = None;
                ui.ctx().request_repaint();
            }
        } else if tree.calculate && !self.selecting && !self.completed {
            self.calculate()?;
            ui.ctx().request_repaint();
        }
        Ok(false)
    }
}
