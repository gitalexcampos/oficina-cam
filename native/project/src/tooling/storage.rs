//! The returned backups are in memory only. The host supplies IDs and its own transactional sink.
use super::*;

pub const TOOL_KEY: &str = "oficina-cam.tools.v1";
pub const PRESET_KEY: &str = "oficina-cam.tool-material-presets.v1";
const INVALID_ID: &str = "Identificador de ferramenta inválido.";
const DUPLICATE: &str = "A biblioteca contém números ou identificadores repetidos.";
const TOO_MANY: &str = "Limite de 500 ferramentas por biblioteca.";
const CONTROL: &str = "Controle de atualização dos presets T3 inválido.";

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Backup {
    pub tools: String,
    pub presets: String,
    pub migrated: String,
}
impl Backup {
    pub fn open(&self) -> Checked<Library> {
        Library::open(&self.tools, &self.presets, &self.migrated)
    }
}

fn parse_tools(raw: &str) -> Checked<Vec<Value>> {
    let data: Value = serde_json::from_str(raw).map_err(|_| "Arquivo da biblioteca não é um JSON válido.")?;
    check(
        data["format"] == TOOLS && n(&data["version"]) == 1.0 && data["tools"].is_array(),
        "Formato ou versão de biblioteca não reconhecido.",
    )?;
    let rows = data["tools"].as_array().unwrap();
    check(rows.len() <= 500, TOO_MANY)?;
    let mut numbers = HashSet::new();
    let mut ids = HashSet::new();
    let mut tools = Vec::new();
    for row in rows {
        let tool = validate_tool(row)?;
        let id = text(&row["id"]);
        check(identifier(id, 80), INVALID_ID)?;
        check(
            numbers.insert(n(&row["toolNumber"]) as u16) && ids.insert(id),
            DUPLICATE,
        )?;
        let mut saved = json!({"id":id});
        merge(&mut saved, &tool);
        tools.push(saved);
    }
    Ok(tools)
}

impl Library {
    pub fn open(tools: &str, presets: &str, migrated: &str) -> Checked<Self> {
        let tools = parse_tools(tools)?;
        let presets = preset::records(presets)?;
        let migrated: Vec<String> = serde_json::from_str(migrated).map_err(|_| CONTROL)?;
        check(migrated.iter().all(|id| identifier(id, 80)), CONTROL)?;
        Ok(Self {
            tools,
            presets,
            migrated,
        })
    }
    pub fn backup(&self) -> Backup {
        let version = if self
            .presets
            .iter()
            .any(|p| matches!(text(&p["referenceCutter"]["tool"]), "tap" | "drill"))
        {
            4
        } else {
            3
        };
        let encode = |v: Value| serde_json::to_string_pretty(&v).unwrap();
        Backup {
            tools: encode(json!({"format":TOOLS,"version":1,"tools":self.tools})),
            presets: encode(json!({"format":PRESETS,"version":version,"presets":self.presets})),
            migrated: json!(self.migrated).to_string(),
        }
    }
    pub(super) fn validate_size(&self) -> Checked<()> {
        check(self.presets.len() <= 2500, preset::LIMIT)?;
        check(
            len(&self.backup().presets) <= 20 * 1024 * 1024,
            "A biblioteca de presets deve ter até 20 MB.",
        )
    }
    /// A fresh profile only. Existing libraries are loaded through open, never reseeded implicitly.
    pub fn factory() -> Checked<Self> {
        let mut result = Self::default();
        result.seed_defaults(&Value::Null)?;
        result.migrate_cutting(&Value::Null)?;
        result.sync()?;
        Ok(result)
    }
    pub fn save_tool(&mut self, input: &Value, original: Option<&Value>, new_id: &str) -> Checked<Value> {
        let tool = validate_tool(input)?;
        let id = original.map(|p| text(&p["id"])).unwrap_or(new_id);
        check(identifier(id, 80), INVALID_ID)?;
        let index = self.tools.iter().position(|v| v["id"] == id);
        if let Some(shown) = original {
            check(
                index.is_some_and(|i| same(&self.tools[i], shown)),
                "Este cadastro mudou em outra aba. Selecione a ferramenta novamente antes de salvar.",
            )?;
        } else {
            check(index.is_none(), DUPLICATE)?;
            check(self.tools.len() < 500, TOO_MANY)?;
        }
        let number = n(&tool["toolNumber"]);
        check(
            !self
                .tools
                .iter()
                .any(|t| t["id"] != id && n(&t["toolNumber"]) == number),
            &format!("T{number} já está cadastrada. Edite esse cadastro ou use outro número."),
        )?;
        let mut saved = json!({"id":id});
        merge(&mut saved, &tool);
        match index {
            Some(i) => self.tools[i] = saved.clone(),
            None => self.tools.push(saved.clone()),
        }
        Ok(saved)
    }
    pub fn delete_tool(&mut self, original: &Value) -> Checked<()> {
        let idx = self
            .tools
            .iter()
            .position(|t| same(t, original))
            .ok_or("Este cadastro mudou em outra aba. Selecione a ferramenta novamente antes de excluir.")?;
        self.tools.remove(idx);
        Ok(())
    }
    fn import_native(&mut self, raw: &str, mut fresh_id: impl FnMut() -> String) -> Checked<Value> {
        let mut added = 0;
        let mut skipped = 0;
        for t in parse_tools(raw)? {
            let number = n(&t["toolNumber"]);
            if let Some(old) = self.tools.iter().find(|x| n(&x["toolNumber"]) == number) {
                check(same(&validate_tool(&t)?,&validate_tool(old)?),
                    &format!("Importação cancelada: T{number} já existe com outros dados. Nenhuma ferramenta foi alterada."))?;
                skipped += 1;
                continue;
            }
            let id = if self.tools.iter().any(|x| x["id"] == t["id"]) {
                fresh_id()
            } else {
                text(&t["id"]).into()
            };
            self.save_tool(&t, None, &id)?;
            added += 1;
        }
        Ok(json!({"added":added,"skipped":skipped}))
    }
    /// Publish only after the host confirms the write. A failing host returns "storage" after
    /// a successful rollback, "restore" if it could not restore the previous bytes.
    pub fn import_file(
        &mut self,
        raw: &str,
        fresh_id: impl FnMut() -> String,
        commit: impl FnOnce(&Backup) -> Checked<()>,
    ) -> Checked<Value> {
        const MB: usize = 1024 * 1024;
        check(raw.len() <= 10 * MB, "size")?;
        let size = raw.len();
        let raw = raw.trim_start_matches('\u{feff}');
        let data: Value = serde_json::from_str(raw).map_err(|_| "json")?;
        let mut draft = self.clone();
        let report = if data["format"] == TOOLS {
            check(size <= MB, "size")?;
            draft.import_native(raw, fresh_id)?
        } else {
            let rows = data["data"].as_array().ok_or("format")?;
            check(
                data["format"].is_null()
                    && rows.iter().any(|v| {
                        ["type", "unit", "geometry"]
                            .iter()
                            .filter(|&&k| v.get(k).is_some())
                            .count()
                            >= 2
                    }),
                "format",
            )?;
            let report = fusion::convert(self, rows)?;
            let tools = report["tools"].as_array().unwrap();
            if tools.is_empty() {
                return Ok(report);
            }
            draft.tools.extend_from_slice(tools);
            draft
                .sync()
                .map_err(|s| if s == preset::LIMIT { "presetLimit" } else { "storage" })?;
            draft.presets.extend_from_slice(report["presets"].as_array().unwrap());
            draft
                .validate_size()
                .map_err(|s| if s == preset::LIMIT { "presetLimit" } else { "storage" })?;
            report
        };
        let backup = draft.backup();
        let readback = backup.open().map_err(|_| "storage")?;
        commit(&backup).map_err(|s| if s == "restore" { "restore" } else { "storage" })?;
        *self = readback;
        Ok(report)
    }
}
