//! Opt-in Windows host. An optional second argument and dropped paths are
//! confined to client-copies. No shell registration or machine output.
//! cargo run --manifest-path native/ui/Cargo.toml --features client --example client_windows -- classic
#[cfg(target_os = "windows")]
mod command_support;

#[cfg(target_os = "windows")]
mod desktop {
    use super::command_support::{client, fonts_with_symbols, save::SaveFlow, CommandProbe};
    use egui::{vec2, Button, Key, Modal, ScrollArea, ViewportBuilder};
    use oficina_project_probe::recovery::{desktop::Store, Snapshot};
    use std::{
        env,
        fs::{self, File, OpenOptions},
        io::{self, Read, Write},
        os::windows::fs::{MetadataExt, OpenOptionsExt},
        path::{Path, PathBuf},
    };

    const RECOVERY: &str = ".recovery.ofcam";
    const PRIMARY: &str = ".ofcam";
    const LIMIT: u64 = 64 * 1024 * 1024;
    const OPEN_REPARSE_POINT: u32 = 0x0020_0000;
    const BACKUP_SEMANTICS: u32 = 0x0200_0000;
    const REPARSE_POINT: u32 = 0x400;

    fn base_ok(s: &str) -> bool {
        let upper = s.to_ascii_uppercase();
        !s.is_empty()
            && s == s.trim()
            && s.encode_utf16().count() <= 120
            && s.chars()
                .all(|c| c.is_alphabetic() || c.is_ascii_digit() || matches!(c, ' ' | '_' | '-'))
            && !matches!(upper.as_str(), "CON" | "PRN" | "AUX" | "NUL")
            && !matches!(
                upper.as_bytes(),
                [b'C', b'O', b'M', b'0'..=b'9'] | [b'L', b'P', b'T', b'0'..=b'9']
            )
    }

    fn admitted(file: &str) -> bool {
        file.strip_suffix(RECOVERY)
            .or_else(|| file.strip_suffix(PRIMARY))
            .is_some_and(base_ok)
    }

    // Hold the directory chain open without FILE_SHARE_DELETE for the session.
    // Never descend through a junction or follow a file symlink.
    struct Copies {
        dir: PathBuf,
        _dirs: Vec<File>,
    }

    impl Copies {
        fn open() -> io::Result<Self> {
            let mut dir = Path::new(env!("CARGO_MANIFEST_DIR"))
                .ancestors()
                .nth(2)
                .unwrap()
                .to_owned();
            let mut dirs = Vec::new();
            for part in ["artifacts", "131", "client-copies"] {
                dir.push(part);
                if part == "client-copies" {
                    match fs::create_dir(&dir) {
                        Err(e) if e.kind() != io::ErrorKind::AlreadyExists => return Err(e),
                        _ => {}
                    }
                }
                let handle = OpenOptions::new()
                    .read(true)
                    .share_mode(3)
                    .custom_flags(BACKUP_SEMANTICS | OPEN_REPARSE_POINT)
                    .open(&dir)?;
                let meta = handle.metadata()?;
                if !meta.is_dir() || meta.file_attributes() & REPARSE_POINT != 0 {
                    return Err(io::ErrorKind::PermissionDenied.into());
                }
                dirs.push(handle);
            }
            Ok(Self { dir, _dirs: dirs })
        }

        fn list(&self) -> io::Result<Vec<String>> {
            let mut entries = vec![];
            for item in fs::read_dir(&self.dir)? {
                let entry = item?;
                let Some(name) = entry.file_name().to_str().map(str::to_owned) else {
                    continue;
                };
                let meta = entry.metadata()?;
                if admitted(&name) && meta.is_file() && meta.file_attributes() & REPARSE_POINT == 0
                {
                    entries.push(name);
                }
            }
            entries.sort();
            Ok(entries)
        }

        fn associated(&self, path: &Path) -> io::Result<Vec<u8>> {
            if path.parent() != Some(self.dir.as_path()) {
                return Err(io::ErrorKind::PermissionDenied.into());
            }
            self.read(
                path.file_name()
                    .and_then(|n| n.to_str())
                    .ok_or(io::ErrorKind::InvalidInput)?,
            )
        }
        fn read(&self, file: &str) -> io::Result<Vec<u8>> {
            if !admitted(file) {
                return Err(io::ErrorKind::InvalidInput.into());
            }
            let input = OpenOptions::new()
                .read(true)
                .share_mode(1)
                .custom_flags(OPEN_REPARSE_POINT)
                .open(self.dir.join(file))?;
            let meta = input.metadata()?;
            if !meta.is_file() || meta.file_attributes() & REPARSE_POINT != 0 || meta.len() > LIMIT
            {
                return Err(io::ErrorKind::InvalidData.into());
            }
            let mut bytes = vec![];
            input.take(LIMIT + 1).read_to_end(&mut bytes)?;
            if bytes.len() as u64 != meta.len() {
                return Err(io::ErrorKind::InvalidData.into());
            }
            Ok(bytes)
        }

        fn write(&self, file: &str, bytes: &[u8]) -> io::Result<()> {
            if !admitted(file) || bytes.len() as u64 > LIMIT {
                return Err(io::ErrorKind::InvalidInput.into());
            }
            let mut out = OpenOptions::new()
                .create_new(true)
                .write(true)
                .share_mode(0)
                .open(self.dir.join(file))?;
            out.write_all(bytes)?;
            out.sync_all()?;
            drop(out);
            if self.read(file)? != bytes {
                return Err(io::ErrorKind::InvalidData.into());
            }
            Ok(())
        }

        // Only issue a receipt after both immutable files round-trip. A failed
        // write never authorizes deleting or replacing an earlier file.
        fn save(&self, flow: &mut SaveFlow, base: &str) -> bool {
            if !base_ok(base) {
                return false;
            }
            let primary = format!("{base}{PRIMARY}");
            let recovery = format!("{base}{RECOVERY}");
            flow.answer(Some(base), |file, data| {
                if file != primary || !matches!(self.dir.join(&recovery).symlink_metadata(), Err(e) if e.kind() == io::ErrorKind::NotFound) {
                    return Err(io::ErrorKind::AlreadyExists.into());
                }
                self.write(file, data)
            });
            let ok = flow
                .record()
                .is_some_and(|(file, data)| file == primary && self.write(&recovery, data).is_ok());
            flow.recovered(ok);
            ok && flow.receipt().is_some()
        }
    }

    struct Window {
        storage: Store,
        prefix: String,
        probe: CommandProbe,
        app: client::Shared,
        copies: Copies,
        choosing: bool,
        name: String,
        entries: Vec<String>,
    }

    impl eframe::App for Window {
        fn ui(&mut self, ui: &mut egui::Ui, _: &mut eframe::Frame) {
            let drop_path = ui.input(|i| match i.raw.dropped_files.as_slice() {
                [file] => Some(file.path().to_path_buf()),
                _ => None,
            });
            if let Some(path) = drop_path {
                let bytes = self.copies.associated(&path).unwrap_or_default();
                let mut app = self.app.borrow_mut();
                let ticket = app.begin_file("drop.ofcam", bytes.len() as u64, true);
                app.deliver_file(ticket, &bytes);
            }
            self.probe.ui(ui);
            ui.ctx()
                .request_repaint_after(std::time::Duration::from_millis(250));
            let now = timestamp();
            let pending = self.app.borrow_mut().autosave(now, false);
            if let Some(data) = pending {
                let success = self.persist(&data, now);
                self.app.borrow_mut().autosaved(timestamp(), success);
            }
            let opening = self.app.borrow().choosing();
            if !opening && self.probe.save.borrow().phase() != "prompt" {
                return;
            }
            let lang = self.app.borrow().language;
            let action = lang.text(if opening {
                "Abrir projeto"
            } else {
                "Salvar projeto"
            });
            let first = !self.choosing;
            if first {
                self.choosing = true;
                self.name = if opening {
                    String::new()
                } else {
                    self.probe
                        .save
                        .borrow()
                        .suggested()
                        .unwrap_or_default()
                        .to_owned()
                };
                self.entries = self.copies.list().unwrap_or_default();
            }
            let mut accept = false;
            let response = Modal::new(egui::Id::unique("client-copies")).show(ui.ctx(), |ui| {
                ui.set_min_width(340.);
                let heading = ui.heading(action);
                ui.label("artifacts/131/client-copies");
                let enabled = if opening {
                    if self.entries.is_empty() {
                        ui.label("—");
                    }
                    ScrollArea::vertical().max_height(260.).show(ui, |ui| {
                        for (i, name) in self.entries.iter().enumerate() {
                            let row = ui.selectable_label(*name == self.name, name.as_str());
                            if first && i == 0 {
                                row.request_focus();
                            }
                            if row.clicked() {
                                self.name = name.clone();
                            }
                            if row.double_clicked() {
                                self.name = name.clone();
                                accept = true;
                            }
                        }
                    });
                    !self.name.is_empty()
                } else {
                    let input = ui
                        .horizontal(|ui| {
                            let input = ui
                                .text_edit_singleline(&mut self.name)
                                .labelled_by(heading.id);
                            ui.label(PRIMARY);
                            input
                        })
                        .inner;
                    if first {
                        input.request_focus();
                    }
                    let valid = base_ok(&self.name);
                    let taken = self.entries.iter().find(|entry| {
                        [PRIMARY, RECOVERY]
                            .into_iter()
                            .any(|ext| entry.eq_ignore_ascii_case(&format!("{}{ext}", self.name)))
                    });
                    if let Some(file) = taken {
                        ui.label(format!("⚠ {file}"));
                    }
                    if !valid {
                        ui.label("⚠  A–Z  ·  0–9  ·  _  ·  -  ·  1–120");
                    }
                    let available = valid && taken.is_none();
                    accept = available
                        && !first
                        && input.lost_focus()
                        && ui.input(|i| i.key_pressed(Key::Enter));
                    available
                };
                ui.horizontal(|ui| {
                    accept |= ui.add_enabled(enabled, Button::new(action)).clicked();
                    if ui.button(lang.text("Cancelar")).clicked() {
                        ui.close();
                    }
                });
            });
            if response.should_close() {
                if opening {
                    self.app.borrow_mut().cancel_open();
                } else {
                    self.probe
                        .save
                        .borrow_mut()
                        .answer::<()>(None, |_, _| unreachable!());
                }
            } else if accept {
                if opening {
                    let bytes = self.copies.read(&self.name).unwrap_or_default();
                    self.app.borrow_mut().file(&bytes);
                } else if !self
                    .copies
                    .save(&mut self.probe.save.borrow_mut(), &self.name)
                {
                    self.app.borrow_mut().message = format!("⚠ {action} · {}{PRIMARY}", self.name);
                } else if let Some(bytes) = self.probe.save.borrow().bytes() {
                    self.persist(&bytes, timestamp());
                }
            } else {
                return;
            }
            self.choosing = false;
            ui.ctx().request_repaint();
        }
    }

    fn timestamp() -> u64 {
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis() as u64
    }
    impl Window {
        fn persist(&self, bytes: &[u8], now: u64) -> bool {
            let Ok(raw) = std::str::from_utf8(bytes) else {
                return false;
            };
            let mut app = self.app.borrow_mut();
            let slot = app.slot(&self.prefix);
            let Ok(record) = Snapshot::new(Some(&slot), app.document_name(), raw.to_owned(), now)
            else {
                return false;
            };
            if self.storage.save(&record).is_err() {
                return false;
            }
            app.recovery(bytes.to_vec());
            true
        }
    }

    pub fn run() -> Result<(), Box<dyn std::error::Error>> {
        let (mode, w, h, touch) = match env::args().nth(1).as_deref() {
            None | Some("classic") => ("classic", 1440., 900., false),
            Some("landscape") => ("landscape", 1024., 768., true),
            Some("portrait") => ("portrait", 768., 1024., true),
            _ => return Err("expected classic, landscape or portrait".into()),
        };
        let copies = Copies::open()?;
        let root = copies.dir.parent().unwrap();
        let storage = Store::open(&root.join("client-recovery")).map_err(|e| format!("{e:?}"))?;
        let input = root.join("save-dock");
        let mut probe = CommandProbe::new(touch, fs::read(input.join(format!("{mode}.request")))?);
        let view = fs::read(input.join(format!("{mode}.view")))?;
        probe.set_project(&fs::read(
            root.join(format!("project-oracle/sample/{mode}-before.ofcam")),
        )?)?;
        let font =
            PathBuf::from(env::var_os("WINDIR").ok_or("missing Windows fonts")?).join("Fonts");
        let title = format!("Oficina CAM 131 | F3 | {mode}");
        let options = eframe::NativeOptions {
            viewport: ViewportBuilder::default()
                .with_title(&title)
                .with_app_id("oficina.cam.131.client")
                .with_drag_and_drop(false)
                .with_inner_size(vec2(w, h)),
            renderer: eframe::Renderer::Wgpu,
            persist_window: false,
            centered: true,
            ..Default::default()
        };
        eframe::run_native(
            &title,
            options,
            Box::new(move |cc| {
                fonts_with_symbols(
                    &cc.egui_ctx,
                    fs::read(font.join("segoeui.ttf"))?,
                    fs::read(font.join("segoeuib.ttf"))?,
                    Some(fs::read(font.join("arialbd.ttf"))?),
                    Some(fs::read(font.join("seguisb.ttf"))?),
                    Some(fs::read(font.join("seguisym.ttf"))?),
                );
                client::fallback(&cc.egui_ctx, fs::read(font.join("msjh.ttc"))?);
                let render = cc.wgpu_render_state.as_ref().ok_or("missing wgpu state")?;
                println!("backend {:?}", render.adapter.get_info().backend);
                probe.attach(&cc.egui_ctx, render.clone(), &view)?;
                let app = probe.start_client(Default::default())?;
                if let Some(file) = env::args_os().nth(2) {
                    let bytes = copies.associated(Path::new(&file)).unwrap_or_default();
                    let mut client = app.borrow_mut();
                    let ticket = client.begin_file("launch.ofcam", bytes.len() as u64, true);
                    client.deliver_file(ticket, &bytes);
                }
                if let Ok(Some(snapshot)) = storage.read(None) {
                    app.borrow_mut().recovery(snapshot.raw.into_bytes());
                }
                Ok(Box::new(Window {
                    storage,
                    prefix: format!("win-{}-{}", std::process::id(), timestamp()),
                    probe,
                    app,
                    copies,
                    choosing: false,
                    name: String::new(),
                    entries: vec![],
                }))
            }),
        )?;
        Ok(())
    }

    #[test]
    fn client_windows_transport() -> io::Result<()> {
        use oficina_project_probe::{face_host::client::Client, portable::Revision, Example};
        use std::time::{SystemTime, UNIX_EPOCH};
        let copies = Copies::open()?;
        for bad in [
            "", r"..\abc", "a/b", "x:y", "NUL", "prN", "CON", "Lpt1", "COM9", "Com¹", "a.", "a ",
            "x.ofcam",
        ] {
            assert!(!base_ok(bad), "{bad}");
        }
        assert!(copies.read("../x.ofcam").is_err());
        assert!(copies.associated(&copies.dir.join("../x.ofcam")).is_err());
        let name = format!(
            "F3 teste-{}-{}",
            std::process::id(),
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        );
        let example = fs::read(
            copies
                .dir
                .parent()
                .unwrap()
                .join("project-oracle/sample/classic-before.ofcam"),
        )?;
        let session = || Client::new(Example::from_before(&example).unwrap());
        let mut c = session();
        c.edit(None).unwrap();
        c.change(6.5).unwrap();
        let work = c.start(false).unwrap();
        c.finish(work).unwrap();
        c.commit().unwrap();
        let at = Revision {
            session: 1,
            version: c.revision(),
        };
        let mut flow = SaveFlow::default();
        let ctx = egui::Context::default();
        flow.prompt(&ctx, c.confirmed().unwrap(), at);
        assert!(copies.save(&mut flow, &name));
        let file = format!("{name}{PRIMARY}");
        let backup = format!("{name}{RECOVERY}");
        let expected = c.confirmed().unwrap().named_copy(&name).unwrap();
        assert!(copies.read(&file)? == expected && copies.read(&backup)? == expected);
        c.saved(at.version, &expected).unwrap();
        assert!(!c.dirty());
        flow.prompt(&ctx, c.confirmed().unwrap(), at);
        assert!(!copies.save(&mut flow, &name));
        assert!(flow.receipt().is_none());
        assert!(copies.write(&file, b"collision").is_err());
        assert!(copies.associated(&copies.dir.join(&file))? == expected);
        assert!(copies.read(&file)? == expected);
        fs::remove_file(copies.dir.join(file))?;
        let mut fresh = session();
        fresh.open(&copies.read(&backup)?).unwrap();
        assert!(fresh.preview().is_none());
        fs::remove_file(copies.dir.join(backup))
    }
}

#[cfg(target_os = "windows")]
fn main() -> Result<(), Box<dyn std::error::Error>> {
    desktop::run()
}
#[cfg(not(target_os = "windows"))]
fn main() {
    eprintln!("Windows-only F3 client");
}
