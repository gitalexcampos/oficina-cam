//! Values of the operation for the panel, read from the project itself.
use crate::shell::inspector::Form;
use oficina_project_probe::{document::Document, face_host::client::Client, machining::Value};

fn text(value: &Value) -> String {
    value
        .as_str()
        .map_or_else(|| value.to_string(), str::to_owned)
}

/// The sample admits one set of parameters, kept in its draft. Only the
/// diameter and the flutes change, and those two come from the editor.
pub(super) fn read(client: &Client) -> Form {
    let bytes = client.source().draft().bytes().unwrap_or_default();
    let Ok(doc) = Document::read(&bytes, false) else {
        return Form::default();
    };
    let draft = &doc.active()["draft"];
    let mut form = Form {
        name: draft["name"].as_str().unwrap_or_default().to_owned(),
        number: text(&draft["toolNumber"]),
        ..Default::default()
    };
    if let Some(parameters) = draft["parameters"].as_object() {
        let plain = parameters.iter().filter(|(_, v)| !v.is_array());
        form.values = plain.map(|(k, v)| (k.clone(), text(v))).collect();
    }
    // The project of a single operation gives its name. With more than one,
    // the client has no name to offer and the field stays empty.
    let saved = client.editing().and_then(|id| {
        let doc = Document::read(&client.bytes().ok()?, false).ok()?;
        let rows = doc.active()["operations"].as_array()?;
        let row = rows.iter().find(|r| r["id"] == id)?;
        Some((row["name"].as_str()?.to_owned(), text(&row["toolNumber"])))
    });
    if let Some((name, number)) = saved {
        (form.name, form.number) = (name, number);
    }
    form
}
