//! src/index.html #post-processor in a three-axis tapping edit.
use super::*;

impl OperationPanel {
    pub(super) fn tapping_post_control(&mut self, ui: &mut Ui, lang: Language) {
        let Some(options) = self.editor.tapping_posts() else { return };
        let Some(current) = self.editor.setup_post() else { return };
        let Some((_, name)) = options.iter().find(|(id, _)| *id == current) else { return };
        let mut change = None;
        ui.horizontal(|ui| {
            let label = ui.label(lang.text("Controlador"));
            let menu = egui::ComboBox::from_id_salt("post-processor")
                .height(310.)
                .selected_text(*name)
                .show_ui(ui, |ui| {
                    for &(id, title) in options {
                        let option = ui.selectable_label(id == current, title);
                        self.targets.insert(format!("post-processor:{id}"), option.rect.center());
                        if option.clicked() && id != current {
                            change = Some(id);
                        }
                    }
                })
                .response
                .labelled_by(label.id);
            self.targets.insert("post-processor".into(), menu.rect.center());
        });
        if let Some(id) = change {
            self.failure = self.editor.change_tapping_post(id).err();
        }
    }
}
