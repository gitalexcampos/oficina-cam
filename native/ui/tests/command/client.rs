//! F3 integrated Windows client. Exercise controls by pointer or emulated
//! touch and keyboard. Only file pickers and delayed delivery use host callbacks.
#![cfg(feature = "client")]
use super::*;
use egui::{TouchDeviceId, TouchId, TouchPhase};
use std::io::Write;

struct Driver {
    h: Harness<'static, CommandProbe>,
    profile: FaceProfile,
    dir: PathBuf,
}

impl Driver {
    fn session(profile: FaceProfile, dir: &Path) -> Self {
        let root = Path::new(CHECKOUT_EVIDENCE);
        let h = command_harness(
            profile,
            &root.join("save-dock"),
            &root.join("project-oracle/sample"),
            |p| {
                p.start_client(Default::default()).unwrap();
            },
            true,
        );
        Self {
            h,
            profile,
            dir: dir.to_path_buf(),
        }
    }

    fn app(&self) -> command_support::client::Shared {
        self.h.state().client.as_ref().unwrap().clone()
    }

    fn snapshot(&self) -> String {
        self.app().borrow().snapshot()
    }

    fn expect(&self, fields: &[&str]) {
        let state = self.snapshot();
        for field in fields {
            assert!(
                state.split(';').any(|s| s == *field),
                "{} missing {field}: {state}",
                self.profile.mode
            );
        }
    }

    fn capture(&mut self, stage: &str) {
        self.h.run_steps(2);
        self.expect(&["fault="]);
        if !self.dir.join("gpu.txt").exists() {
            fs::write(self.dir.join("gpu.txt"), self.app().borrow().gpu_details()).unwrap();
        }
        let mut log = fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open(self.dir.join("snapshots.txt"))
            .unwrap();
        writeln!(
            log,
            "{stage}|{}|{}",
            self.snapshot(),
            self.app().borrow().message
        )
        .unwrap();
        let image = self.h.render().unwrap();
        assert_eq!([image.width(), image.height()], self.profile.size);
        image.save(self.dir.join(format!("{stage}.png"))).unwrap();
    }

    fn target(&self, id: &str, enabled: bool) -> egui::Pos2 {
        let xy = self.app().borrow().target(id);
        let m = self.profile.mode;
        assert_eq!(xy.len(), 5, "{m} missing {id}: {}", self.snapshot());
        let [w, h] = self.profile.size;
        assert!(
            xy[0] >= 0.
                && xy[0] < w as f32
                && xy[1] >= 0.
                && xy[1] < h as f32
                && xy[2] > 0.
                && xy[3] > 0.,
            "{m} {id} {xy:?}"
        );
        assert_eq!(
            xy[4],
            u8::from(enabled) as f32,
            "{m} {id} {}",
            self.snapshot()
        );
        pos2(xy[0], xy[1])
    }

    fn click(&mut self, id: &str) {
        self.pointer(self.target(id, true));
    }

    /// The landscape tablet folds the tree when the editor closes, and the
    /// foot of the tree may be below the fold.
    fn reveal(&mut self, id: &str) {
        if self.profile.mode != "landscape" {
            return;
        }
        if self.app().borrow().target("project").len() == 5 {
            self.click("project");
        }
        let [_, h] = self.profile.size;
        for _ in 0..12 {
            if self.app().borrow().target(id).len() == 5 {
                return;
            }
            let events = &mut self.h.input_mut().events;
            events.push(Event::PointerMoved(pos2(160., h as f32 * 0.6)));
            events.push(Event::MouseWheel {
                unit: egui::MouseWheelUnit::Point,
                delta: egui::vec2(0., -200.),
                phase: TouchPhase::Move,
                source: egui::MouseWheelSource::Unknown,
                modifiers: Modifiers::NONE,
            });
            self.h.run_steps(4);
        }
    }

    fn pointer(&mut self, pos: egui::Pos2) {
        for pressed in [true, false] {
            let events = &mut self.h.input_mut().events;
            if self.profile.touch {
                events.push(Event::Touch {
                    device_id: TouchDeviceId(1),
                    id: TouchId(1),
                    pos,
                    force: None,
                    phase: if pressed {
                        TouchPhase::Start
                    } else {
                        TouchPhase::End
                    },
                });
            }
            if pressed {
                events.push(Event::PointerMoved(pos));
            }
            events.push(Event::PointerButton {
                pos,
                button: PointerButton::Primary,
                pressed,
                modifiers: Modifiers::NONE,
            });
            if self.profile.touch && !pressed {
                events.push(Event::PointerGone);
            }
            self.h.run_steps(2);
        }
        self.h.run_steps(3);
        self.expect(&["fault="]);
    }

    fn enter(&mut self, raw: &str, canonical: &str) {
        self.click("diameter");
        self.expect(&["focus=diameter"]);
        self.h.key_press_modifiers(
            Modifiers {
                ctrl: true,
                command: true,
                ..Modifiers::NONE
            },
            Key::A,
        );
        self.h.run_steps(2);
        self.h.input_mut().events.push(Event::Text(raw.into()));
        self.h.run_steps(2);
        self.h.key_press(Key::Tab);
        self.h.run_steps(4);
        self.expect(&[
            "focus=flutes",
            &format!("diameter={canonical}"),
            "segments=0",
        ]);
    }

    fn new_face(&mut self) {
        self.click("operations");
        self.click("face");
        self.expect(&["phase=editor", "diameter=4"]);
        self.click("tool");
        self.expect(&["phase=tool", "diameter=4"]);
        self.target("commit", false);
    }

    fn path(&self, kind: &str) -> Vec<u8> {
        let mode = self.profile.mode;
        let actual = self.app().borrow().preview();
        let oracle = Path::new(CHECKOUT_EVIDENCE).join(format!("save-dock/{mode}-{kind}.oracle"));
        assert!(
            !actual.is_empty() && actual == fs::read(oracle).unwrap(),
            "{mode} {kind} trajectory"
        );
        self.expect(&["segments=293", "passes=73", "points=146"]);
        actual
    }

    fn save(&mut self) -> Vec<u8> {
        let save = self.h.state().save.clone();
        let mode = self.profile.mode;
        let root = Path::new(CHECKOUT_EVIDENCE);
        let before = self.app().borrow().bytes();
        assert!(
            before
                == fs::read(root.join(format!("save-dock/add-windows-{mode}-ready.bin"))).unwrap()
        );
        self.click("save");
        assert_eq!(save.borrow().phase(), "prompt");
        assert_eq!(save.borrow().suggested(), Some("Projeto CAM"));
        save.borrow_mut().answer(None, |_, _| -> Result<(), ()> {
            panic!("download on cancellation")
        });
        self.h.run_steps(4);
        assert_eq!(save.borrow().phase(), "cancelled");
        assert!(save.borrow().record().is_none() && save.borrow().receipt().is_none());
        assert!(self.app().borrow().bytes() == before);
        self.expect(&["focus=save", "dirty=true"]);
        self.capture("save-cancelled");
        self.click("save");
        assert_eq!(save.borrow().phase(), "prompt");
        let mut copy = Vec::new();
        save.borrow_mut()
            .answer(Some("Controle131"), |name, bytes| {
                assert_eq!(name, "Controle131.ofcam");
                copy.extend_from_slice(bytes);
                Ok::<_, ()>(())
            });
        assert_eq!(save.borrow().phase(), "requested");
        assert!(save.borrow().record() == Some(("Controle131.ofcam", copy.as_slice())));
        assert!(copy == fs::read(root.join(format!("ref-{mode}/demo.ofcam"))).unwrap());
        save.borrow_mut().recovered(true);
        assert_eq!(save.borrow().phase(), "recovered");
        assert!(!save.borrow().receipt().unwrap().dirty);
        self.capture("saved");
        self.expect(&["dirty=false", "rows=1,ready,6.5,true,true"]);
        assert!(self.app().borrow().bytes() == copy);
        self.path("draft");
        fs::write(self.dir.join("Controle131.ofcam"), &copy).unwrap();
        copy
    }

    fn first(&mut self) -> Vec<u8> {
        self.expect(&["phase=start", "rows="]);
        self.click("start");
        self.expect(&["phase=workspace", "rows="]);
        self.capture("example");
        self.new_face();
        self.enter("6,5", "6.5");
        self.capture("tab");
        self.click("calculate");
        let path = self.path("draft");
        fs::write(self.dir.join("preview.bin"), path).unwrap();
        self.capture("preview");
        self.click("commit");
        self.expect(&["phase=workspace", "rows=1,ready,6.5,true,true"]);
        self.path("draft");
        self.reveal("up1");
        self.target("up1", false);
        self.target("down1", false);
        self.capture("added");
        self.reveal("select1");
        self.click("select1");
        self.expect(&["rows=1,ready,6.5,false,true", "segments=0", "passes=73"]);
        self.click("select1");
        self.path("draft");
        self.save()
    }

    fn reopen(&mut self, copy: &[u8]) {
        self.click("start");
        if self.profile.touch {
            self.click("project");
        }
        self.click("open");
        let app = self.app();
        assert!(app.borrow().choosing());
        app.borrow_mut().cancel_open();
        self.h.run_steps(4);
        assert!(!app.borrow().choosing());
        self.expect(&["phase=workspace", "rows=", "focus=open"]);
        self.click("open");
        assert!(app.borrow().choosing());
        assert!(app.borrow_mut().file(copy));
        self.h.run_steps(4);
        self.expect(&[
            "phase=workspace",
            "rows=1,pending,6.5,true,false",
            "segments=0",
            "rev=0",
        ]);
        assert!(app.borrow().preview().is_empty() && app.borrow().bytes() == copy);
        self.capture("opened");
        app.borrow_mut().hold(true);
        self.reveal("recalc");
        self.click("recalc");
        self.expect(&["phase=recalculating", "rows=1,calculating,6.5,true,false"]);
        self.reveal("edit1");
        self.target("edit1", false);
        self.target("save", false);
        self.reveal("remove1");
        self.target("remove1", false);
        self.click("top");
        self.expect(&["phase=recalculating", "moves=1", "rev=1", "dirty=true"]);
        let rotated = app.borrow().bytes();
        assert_ne!(rotated, copy);
        self.capture("recalculating");
        self.h.key_press(Key::Escape);
        self.h.run_steps(4);
        self.expect(&["phase=recalculating", "focus=cancel"]);
        self.h.key_press(Key::Enter);
        self.h.run_steps(4);
        self.expect(&[
            "phase=cancelled",
            "rows=1,pending,6.5,true,false",
            "segments=0",
        ]);
        app.borrow_mut().hold(false);
        self.h.run_steps(4);
        self.expect(&["stale=1", "rev=1", "segments=0", "dirty=true"]);
        assert!(app.borrow().preview().is_empty() && app.borrow().bytes() == rotated);
        self.capture("cancelled");
        self.click("close");
        self.reveal("recalc");
        self.click("recalc");
        self.expect(&["phase=done", "rows=1,ready,6.5,true,false", "focus=close"]);
        let path = self.path("draft");
        fs::write(self.dir.join("recalculated.bin"), path).unwrap();
        self.capture("recalculated");
        self.click("close");
        self.expect(&["phase=workspace", "focus=model"]);
        assert!(app.borrow().bytes() == rotated);
        self.path("draft");
        self.capture("returned");
    }

    fn variants(&mut self) {
        self.click("row1");
        self.expect(&["phase=editor", "editing=1"]);
        self.target("commit", false);
        self.click("tool");
        self.enter("1/0", "NaN");
        self.click("calculate");
        self.expect(&[
            "phase=tool",
            "editing=1",
            "rows=1,dirty,6.5,true,true",
            "focus=calculate",
            "segments=0",
        ]);
        assert!(self
            .app()
            .borrow()
            .message
            .contains("Parâmetros devem ser números positivos"));
        self.capture("refused-calculate");
        self.enter("1/4 in", "6.35");
        self.click("calculate");
        self.path("edit");
        self.click("commit");
        self.expect(&["rows=1,ready,6.35,true,true"]);
        self.path("edit");
        self.capture("updated");
        self.new_face();
        self.enter("1/0", "NaN");
        self.click("commit");
        // resetDraft at src/app/app.js:1168 clears the highlight on New.
        // The checked row is still included in the saved program.
        self.expect(&[
            "phase=tool",
            "editing=0",
            "focus=commit",
            "rows=1,ready,6.35,true,false",
        ]);
        assert!(self
            .app()
            .borrow()
            .message
            .contains("Parâmetros devem ser números positivos"));
        self.capture("refused-add");
        self.enter("6,5", "6.5");
        self.click("commit");
        self.expect(&["rows=1,ready,6.35,true,false/2,pending,6.5,true,true"]);
        self.reveal("up2");
        self.click("up2");
        self.expect(&["rows=2,pending,6.5,true,true/1,ready,6.35,true,false"]);
        self.capture("reordered");
        self.reveal("row2");
        self.click("row2");
        self.expect(&["phase=editor", "editing=2"]);
        self.target("commit", false);
        self.click("discard");
        self.reveal("edit2");
        self.click("edit2");
        self.expect(&["phase=editor", "editing=2"]);
        self.target("commit", false);
        self.click("discard");
        self.reveal("remove1");
        self.click("remove1");
        self.expect(&["rows=2,pending,6.5,true,false", "segments=0"]);
        self.reveal("recalc");
        self.click("recalc");
        self.expect(&["phase=done", "rows=2,ready,6.5,true,false"]);
        self.click("close");
        self.path("draft");
        self.capture("pending-returned");
    }
}

#[test]
fn client_flow() {
    let dir = PathBuf::from(env::var_os("OFICINA_REGION_FIELDS").expect("fresh F3 run directory"));
    let only = env::var("OFICINA_ONLY").ok();
    assert!(only
        .as_deref()
        .is_none_or(|m| FACE_PROFILES.iter().any(|p| p.mode == m)));
    for profile in FACE_PROFILES {
        let mode = profile.mode;
        if only.as_deref().is_some_and(|m| m != mode) {
            continue;
        }
        let out = dir.join(format!("native-{mode}"));
        fs::create_dir(&out).unwrap();
        let copy = Driver::session(profile, &out).first();
        let mut second = Driver::session(profile, &out);
        second.reopen(&copy);
        second.variants();
        println!("{mode}: DX12 integrated client, {} bytes", copy.len());
    }
}

#[test]
fn project_tabs() {
    use oficina_project_probe::recovery::{desktop::Store, Snapshot};
    let dir = PathBuf::from(env::var_os("OFICINA_REGION_FIELDS").unwrap());
    let input =
        fs::read(Path::new(CHECKOUT_EVIDENCE).join("f3-08/native-classic/Controle131.ofcam"))
            .unwrap();
    let parked = fs::read(dir.join("v54.ofcam")).unwrap();
    for profile in FACE_PROFILES {
        if env::var("OFICINA_ONLY").is_ok_and(|m| m != profile.mode) {
            continue;
        }
        let session = dir.join(format!("tabs-win-{}-{}", profile.mode, std::process::id()));
        fs::create_dir(&session).unwrap();
        let mut d = Driver::session(profile, &session);
        let app = d.app();
        d.click("open");
        assert!(app.borrow_mut().file(&input));
        d.h.run_steps(4);
        d.expect(&["tab=2", "tabs=1", "dirty=false"]);
        d.click("top");
        let first = app.borrow().bytes();
        d.click("open");
        assert!(!app.borrow_mut().file(b"{"));
        d.h.run_steps(4);
        assert_eq!(app.borrow().bytes(), first);
        let other = std::str::from_utf8(&input)
            .unwrap()
            .replacen("Controle131", "Segunda131", 1);
        assert_ne!(other.as_bytes(), input);
        let ticket = app
            .borrow_mut()
            .begin_file("Segunda131.ofcam", other.len() as u64, true);
        assert!(app.borrow_mut().deliver_file(ticket, other.as_bytes()));
        assert!(!app.borrow_mut().deliver_file(ticket, &input));
        d.h.run_steps(4);
        d.click("side");
        let second = app.borrow().bytes();
        assert!(second != first);
        d.click("open");
        assert!(app.borrow_mut().file(&parked));
        d.h.run_steps(4);
        d.expect(&["tabs=3", "tab=4", "archive=true"]);
        assert_eq!(app.borrow().bytes(), parked);
        d.click("save");
        let save = d.h.state().save.clone();
        save.borrow_mut().answer::<()>(None, |_, _| unreachable!());
        d.h.run_steps(4);
        d.expect(&["archive=true", "dirty=false"]);
        d.click("draft-0");
        d.expect(&["archive=true", "dirty=true"]);
        assert_eq!(
            app.borrow().bytes(),
            fs::read(dir.join("resumed.ofcam")).unwrap()
        );
        d.capture("draft");
        let pair = fs::read(dir.join("pair.ofcam")).unwrap();
        d.click("open");
        assert!(app.borrow_mut().file(&pair));
        d.h.run_steps(4);
        d.click("setup-1");
        let switched = app.borrow().bytes();
        let before = oficina_project_probe::document::Document::read(&pair, false).unwrap();
        let after = oficina_project_probe::document::Document::read(&switched, false).unwrap();
        assert!(std::ptr::eq(before.active(), &before.setups()[0]["state"]));
        assert!(std::ptr::eq(after.active(), &after.setups()[1]["state"]));
        assert_eq!(after.setups(), before.setups());
        fs::write(session.join("switched.ofcam"), switched).unwrap();
        d.capture("switched");
        d.click("close-tab");
        d.click("discard-tab");
        d.expect(&["tabs=3", "tab=4", "archive=true"]);
        d.click("tab-2");
        d.expect(&["dirty=true", "tab=2"]);
        assert_eq!(app.borrow().bytes(), first);
        d.click("close-tab");
        d.click("keep");
        d.expect(&["dirty=true", "tabs=3"]);
        d.click("tab-3");
        assert_eq!(app.borrow().bytes(), second);
        assert!(app.borrow_mut().autosave(0, false).is_none());
        assert!(app.borrow_mut().autosave(3999, false).is_none());
        let raw = app.borrow_mut().autosave(4000, false).unwrap();
        assert_eq!(raw, second);
        let slot = app.borrow_mut().slot("test");
        let record =
            Snapshot::new(Some(&slot), "Camera", String::from_utf8(raw).unwrap(), 4000).unwrap();
        let root = session.join("recovery");
        Store::open(&root).unwrap().save(&record).unwrap();
        app.borrow_mut().autosaved(4001, true);
        d.capture("three");
        d.click("close-tab");
        d.click("discard-tab");
        d.expect(&["tabs=2"]);
        drop(d);
        drop(app);
        let mut d = Driver::session(profile, &session);
        let recovered = Store::open(&root).unwrap().read(None).unwrap().unwrap();
        d.app().borrow_mut().recovery(recovered.raw.into_bytes());
        d.h.run_steps(4);
        d.click("recover");
        assert_eq!(d.app().borrow().bytes(), second);
        d.expect(&["tabs=1", "rows=1,pending,6.5,true,false", "segments=0"]);
        d.reveal("recalc");
        d.click("recalc");
        d.h.run_steps(6);
        d.expect(&["passes=73", "points=146", "phase=done"]);
        assert!(
            d.app().borrow().preview()
                == fs::read(Path::new(CHECKOUT_EVIDENCE).join("f3-08/native-classic/preview.bin"))
                    .unwrap()
        );
        d.capture("recovered");
        println!("{}", session.display());
    }
}

// P49 and V-XY: tests/browser/operation-ui-benchmark-geometry.cjs.
// Capture the live view's local corner projections, including the 900-high
// classic client. Do not reuse the desktop benchmark's 860-high coordinates.
impl Driver {
    fn witness(&self, index: usize) -> egui::Pos2 {
        let targets = self.app().borrow().area_targets();
        let pos = pos2(targets[index * 2], targets[index * 2 + 1]);
        let [w, h] = self.profile.size;
        assert!(
            pos.x > 0. && pos.x < w as f32 && pos.y > 0. && pos.y < h as f32,
            "xy target {index} {pos:?}"
        );
        pos
    }

    fn xy(&mut self, index: usize) {
        self.pointer(self.witness(index));
    }

    fn area(&self, phase: &str) -> Vec<String> {
        let state = self.app().borrow().area_state();
        if !self.dir.join("gpu.txt").exists() {
            fs::write(self.dir.join("gpu.txt"), self.app().borrow().gpu_details()).unwrap();
        }
        let mut log = fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open(self.dir.join("area.txt"))
            .unwrap();
        writeln!(log, "{state}").unwrap();
        let parts = state.split('|').map(str::to_owned).collect::<Vec<_>>();
        assert_eq!(parts[0], phase, "{state}");
        parts
    }

    fn select_xy(&mut self) {
        self.click("start");
        self.click("operations");
        self.click("zlevel");
        self.expect(&["phase=area"]);
        self.area("entry");
        self.xy(0);
        self.area("area");
        self.capture("geometry");
        let cavity = self.witness(9);
        self.xy(1);
        self.area("pick");
        self.xy(2);
        assert_eq!(self.area("first")[1], "view");
        self.h.key_press(Key::Escape);
        self.h.run_steps(4);
        self.area("area");
        self.xy(1);
        self.xy(2);
        let upper = self.witness(3);
        if self.profile.mode == "portrait" {
            assert!((cavity.x - upper.x).abs() < 145.5 && (cavity.y - upper.y).abs() < 22.);
        }
        self.xy(3);
        let region = self.area("region");
        assert_eq!(region[1], "view");
        assert_eq!(region[11], "false");
        for (i, expected) in [18., 18., 54., 54.].into_iter().enumerate() {
            let number = region[i + 2].parse::<f64>().unwrap();
            assert!((number - expected).abs() < 0.15, "{region:?}");
        }
        self.capture("corners");
        self.xy(4);
        self.h.key_press_modifiers(
            Modifiers {
                ctrl: true,
                command: true,
                ..Modifiers::NONE
            },
            Key::A,
        );
        self.h.run_steps(2);
        self.h.input_mut().events.push(Event::Text("20".into()));
        self.h.run_steps(2);
        self.h.key_press(Key::Tab);
        self.h.run_steps(4);
        self.xy(6);
        let warning = self.area("region");
        assert_eq!(warning[6], "20");
        assert_eq!(warning[8], "false");
        assert_eq!(warning[10], "preclear");
        assert!(self.app().borrow().area_paths().is_empty());
        self.capture("preclear");
        self.xy(5);
        self.area("checked");
        self.xy(6);
        let calculated = self.area("calculated");
        assert_eq!(calculated[8], "true");
        assert_eq!(calculated[10], "-");
        let paths = self.app().borrow().area_paths();
        assert!(!paths.is_empty() && paths.iter().all(|n| n.is_finite()));
        let packed = paths
            .iter()
            .flat_map(|v| v.to_le_bytes())
            .collect::<Vec<_>>();
        fs::write(self.dir.join("paths.bin"), &packed).unwrap();
        // A separate 1440x900 capture in this frozen set keeps the desktop
        // client and reference at the same size. Compare bytes, not a tolerance.
        let width = self.profile.size[0];
        let (facets, points, rejected) = match width {
            1440 => (229, 1198, 474),
            1024 => (213, 1199, 466),
            768 => (255, 1211, 453),
            _ => unreachable!(),
        };
        for (index, expected) in [(9, facets), (12, 116), (13, points), (14, rejected)] {
            assert_eq!(
                calculated[index],
                expected.to_string(),
                "XY {width} {calculated:?}"
            );
        }
        let reference = Path::new(CHECKOUT_EVIDENCE)
            .join("f3-xy-35189db51bd443e39073d9885518f3d4")
            .join(format!("{width}.paths.f64le"));
        let oracle = fs::read(reference).unwrap();
        let actual = &packed;
        assert_eq!(actual.len(), oracle.len());
        if let Some(i) = actual.iter().zip(&oracle).position(|(a, b)| a != b) {
            panic!("XY {width} byte {i}, value {}", i / 8);
        }
        self.capture("contour");
        self.xy(8);
        self.expect(&["phase=workspace", "rows="]);
        self.capture("return");
        println!("{}: V-XY Windows {} values", self.profile.mode, paths.len());
    }
}

#[test]
fn client_area() {
    let dir = PathBuf::from(env::var_os("OFICINA_REGION_FIELDS").expect("fresh F3 run directory"));
    let only = env::var("OFICINA_ONLY").ok();
    assert!(only
        .as_deref()
        .is_none_or(|m| FACE_PROFILES.iter().any(|p| p.mode == m)));
    for profile in FACE_PROFILES {
        let mode = profile.mode;
        if only.as_deref().is_some_and(|m| m != mode) {
            continue;
        }
        let out = dir.join(format!("native-area-{mode}"));
        fs::create_dir(&out).unwrap();
        Driver::session(profile, &out).select_xy();
    }
}
