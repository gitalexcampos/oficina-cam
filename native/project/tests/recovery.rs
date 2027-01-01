//! P09 / V-REC: mirror tests/helpers/recovery-index-cases.mjs on real files.
#![cfg(not(target_arch = "wasm32"))]

use oficina_project_probe::recovery::{
    desktop::Store, Autosave, Error, Index, Snapshot, State, MAX_BYTES,
};
use serde_json::{json, Value};
use std::{
    fs,
    path::{Path, PathBuf},
    sync::{Arc, Barrier},
    time::{SystemTime, UNIX_EPOCH},
};

struct Profile(PathBuf);

impl Profile {
    fn new() -> Self {
        let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../artifacts/131");
        let id = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let path = root.join(format!("f4-recovery-{}-{id}", std::process::id()));
        fs::create_dir(&path).unwrap();
        Self(path)
    }

    fn seed(&self, count: usize) {
        fs::write(self.0.join("recovery-index.json"), index(count).to_string()).unwrap();
        for i in count.saturating_sub(2)..count {
            let body = sample(i).value().to_string();
            fs::write(self.0.join(format!("recovery-tab-s{i}.json")), body).unwrap();
        }
    }

    fn restart(&self) -> Store {
        Store::open(&self.0).unwrap()
    }
}

impl Drop for Profile {
    fn drop(&mut self) {
        for entry in fs::read_dir(&self.0).unwrap().flatten() {
            if entry.file_type().unwrap().is_file()
                && entry.file_name().to_string_lossy().starts_with("recovery")
            {
                let _ = fs::remove_file(entry.path());
            }
        }
        let _ = fs::remove_dir(&self.0);
    }
}

fn sample(i: usize) -> Snapshot {
    Snapshot::new(
        Some(&format!("s{i}")),
        "Peca.ofcam",
        format!("project {i}"),
        i as u64,
    )
    .unwrap()
}

fn index(count: usize) -> Value {
    let slots: Vec<_> = (0..count)
        .map(|i| json!({"slotId":format!("s{i}"),"name":"Peca.ofcam","savedAt":i}))
        .collect();
    json!({"version":1,"latest":format!("s{}",count-1),"slots":slots})
}

#[test]
fn concurrent_last_slot_has_one_winner_and_no_orphan() {
    let p = Profile::new();
    p.seed(9999);
    let gate = Arc::new(Barrier::new(2));
    let workers = [9999, 10000].map(|id| {
        let gate = gate.clone();
        let store = p.restart();
        std::thread::spawn(move || {
            gate.wait();
            store.save(&sample(id))
        })
    });
    let results = workers.map(|worker| worker.join().unwrap());
    let (winner, loser) = match results {
        [Ok(()), Err(Error::Full)] => (9999, 10000),
        [Err(Error::Full), Ok(())] => (10000, 9999),
        _ => panic!("unexpected result: {results:?}"),
    };
    assert_eq!(Error::Full.name(), "QuotaExceededError");
    assert_eq!(Error::Full.code(), Some("RECOVERY_INDEX_FULL"));
    assert!(!p.0.join(format!("recovery-tab-s{loser}.json")).exists());
    let db = p.restart();
    assert_eq!(db.list().unwrap().len(), 10000);
    assert_eq!(db.read(None).unwrap(), Some(sample(winner)));
    let mut update = sample(winner);
    update.raw = "updated".to_owned();
    db.save(&update).unwrap();
    assert_eq!(db.save(&sample(loser)), Err(Error::Full));
    drop(db);
    assert_eq!(p.restart().read(None).unwrap(), Some(update));
    assert_eq!(p.restart().read(Some(sample(loser).slot())).unwrap(), None);
}

#[test]
fn legacy_overflow_requires_explicit_rescue_and_preserves_previous_body_on_failure() {
    let p = Profile::new();
    p.seed(10001);
    let db = p.restart();
    let ids = db
        .list()
        .unwrap()
        .into_iter()
        .map(|m| m.slot_id)
        .collect::<Vec<_>>();
    assert_eq!(
        ids,
        (0..10001)
            .rev()
            .map(|i| format!("s{i}"))
            .collect::<Vec<_>>()
    );
    assert_eq!(db.read(None).unwrap(), Some(sample(10000)));
    let mut update = sample(9999);
    update.raw = "updated".to_owned();
    assert_eq!(db.save(&update), Err(Error::Full));
    assert_eq!(db.save(&sample(10001)), Err(Error::Full));
    assert_eq!(db.remove(None), Err(Error::Full));
    assert_eq!(db.remove(Some("missing")), Err(Error::Full));
    assert_eq!(db.read(Some("s9999")).unwrap(), Some(sample(9999)));
    #[cfg(windows)]
    {
        let hold = hold_file(&p, "recovery-index.json");
        assert!(db.remove(Some("s10000")).is_err());
        drop(hold);
        assert_eq!(p.restart().read(None).unwrap(), Some(sample(10000)));
    }
    db.remove(Some("s10000")).unwrap();
    drop(db);
    let db = p.restart();
    assert_eq!(db.list().unwrap().len(), 10000);
    assert_eq!(db.read(Some("s10000")).unwrap(), None);
    assert_eq!(db.read(None).unwrap(), Some(sample(9999)));
    db.save(&update).unwrap();
    assert_eq!(db.read(None).unwrap(), Some(update));
}

#[cfg(windows)]
fn hold_file(p: &Profile, key: &str) -> fs::File {
    use std::os::windows::fs::OpenOptionsExt;
    // A real Windows sharing violation blocks atomic replacement, while allowing reads.
    fs::OpenOptions::new()
        .read(true)
        .share_mode(3)
        .open(p.0.join(key))
        .unwrap()
}

#[cfg(windows)]
#[test]
fn interrupted_native_write_then_reopen_the_last_committed_f3_file() {
    use oficina_project_probe::Example;
    use sha2::{Digest, Sha256};
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../artifacts/131");
    let before = fs::read(root.join("project-oracle/sample/classic-before.ofcam")).unwrap();
    let raw = fs::read_to_string(root.join("f3-08/native-classic/Controle131.ofcam")).unwrap();
    assert_eq!(
        format!("{:x}", Sha256::digest(raw.as_bytes())),
        "09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee"
    );
    let p = Profile::new();
    let prior = Snapshot::new(Some("s1"), "Controle131.ofcam", raw, 1).unwrap();
    let db = p.restart();
    db.save(&prior).unwrap();
    let hold = hold_file(&p, "recovery-tab-s1.json");
    assert!(db.save(&sample(1)).is_err());
    drop(hold);
    let hold = hold_file(&p, "recovery-index.json");
    assert!(db.save(&sample(2)).is_err());
    drop(hold);
    drop(db);
    let host = Example::from_before(&before).unwrap();
    let db = p.restart();
    let read = db.read(None).unwrap().unwrap();
    assert_eq!(read, prior);
    let pending = host.reopen(read.raw.as_bytes()).unwrap();
    assert_eq!(pending.operation_id(), 1);
    assert!(pending.bytes().unwrap() == prior.raw.as_bytes());
    #[cfg(feature = "host")]
    {
        let fresh = pending.recalculate_face().unwrap();
        assert_eq!(fresh.drawing.motion_count, 147);
        assert_eq!(
            fresh.drawing.segments,
            host.calculate(6.5).unwrap().drawing.segments
        );
    }
    // Native writes the body first. Only an explicit ID finds a not-yet-indexed body.
    assert_eq!(db.list().unwrap().len(), 1);
    assert_eq!(db.read(Some("s2")).unwrap(), Some(sample(2)));
    db.save(&sample(2)).unwrap();
    assert_eq!(db.read(None).unwrap(), Some(sample(2)));
    assert_eq!(db.read(Some("s1")).unwrap(), Some(prior));
}

#[test]
fn pre_tabs_is_read_in_place_and_stable_ties_keep_oldest_position() {
    let p = Profile::new();
    let legacy = Snapshot::new(None, " Peca.ofcam ", "pre-tabs".to_owned(), 1).unwrap();
    fs::write(p.0.join("recovery.json"), legacy.value().to_string()).unwrap();
    let db = p.restart();
    assert_eq!(db.read(None).unwrap(), Some(legacy.clone()));
    assert_eq!(db.list().unwrap()[0].slot_id, "legacy");
    assert!(!p.0.join("recovery-index.json").exists());
    db.save(&sample(1)).unwrap();
    db.save(&sample(2)).unwrap();
    db.remove(None).unwrap();
    assert_eq!(db.read(None).unwrap(), Some(legacy.clone()));
    db.remove(Some("s1")).unwrap();
    assert_eq!(db.read(Some("legacy")).unwrap(), Some(legacy));
}

#[test]
fn corrupt_index_cannot_publish_a_replacement_or_delete_data() {
    let mut normal = index(10000);
    normal["latest"] = Value::Null;
    let old = Index::parse(&normal, false).unwrap();
    assert_eq!(old.select(None).unwrap(), None);
    assert_eq!(old.select(Some("s9999")).unwrap(), Some("s9999"));
    assert_eq!(old.list().len(), 10000);
    normal["latest"] = json!("missing");
    assert_eq!(Index::parse(&normal, false), Err(Error::Data));
    let mut over = index(10001);
    for latest in [json!("missing"), Value::Null] {
        over["latest"] = latest;
        assert_eq!(Index::parse(&over, false), Err(Error::Data));
    }
    over.as_object_mut().unwrap().shift_remove("latest");
    assert_eq!(Index::parse(&over, false), Err(Error::Data));
    over["latest"] = json!("s10000");
    over["slots"][0]["savedAt"] = json!(-1);
    assert_eq!(Index::parse(&over, false), Err(Error::Data));
    over["slots"][0] = over["slots"][1].clone();
    assert_eq!(Index::parse(&over, false), Err(Error::Data));
    assert_eq!(Index::parse(&index(10002), false), Err(Error::Data));
    let p = Profile::new();
    p.seed(2);
    let mut malformed = index(2);
    malformed["slots"][0] = malformed["slots"][1].clone();
    let path = p.0.join("recovery-index.json");
    fs::write(&path, malformed.to_string()).unwrap();
    let db = p.restart();
    assert_eq!(db.list(), Err(Error::Data));
    assert_eq!(db.read(None), Err(Error::Data));
    assert_eq!(db.remove(Some("s1")), Err(Error::Data));
    assert_eq!(db.save(&sample(3)), Err(Error::Data));
    assert_eq!(fs::read_to_string(path).unwrap(), malformed.to_string());
    assert_eq!(db.read(Some("s1")).unwrap(), Some(sample(1)));
    assert_eq!(db.read(Some("s3")).unwrap(), None);
}

#[test]
fn raw_byte_limit_ids_local_handles_and_unnamed_records() {
    for bad in [
        "",
        "../settings",
        "a/b",
        r"a\b",
        "a.json",
        "ç",
        &"x".repeat(81),
    ] {
        assert_eq!(
            Snapshot::new(Some(bad), "x", "p".to_owned(), 1),
            Err(Error::Data)
        );
    }
    for field in ["slotId", "raw"] {
        let mut value = sample(1).value();
        value[field] = Value::Null;
        assert_eq!(Snapshot::parse(value, 0), Err(Error::Data));
    }
    let record = Snapshot::parse(
        json!({"raw":"ok","name":" \u{feff}a:b?.ofcam ","projectHandle":{"path":"ignored"}}),
        4,
    )
    .unwrap();
    assert_eq!(record.name, "a-b-.ofcam");
    assert_eq!(record.saved_at, 4.into());
    assert!(record.value()["projectHandle"].is_null());
    assert_eq!(Snapshot::new(None, "", "".into(), 1), Err(Error::Data));
    let mut exact = Snapshot::new(None, "", "é".repeat(MAX_BYTES / 2), 1).unwrap();
    assert_eq!(exact.name, "Projeto CAM.ofcam");
    exact.raw.push('x');
    assert_eq!(Index::default().replace(&exact), Err(Error::Data));
}

#[test]
fn autosave_debounce_bound_serial_flush_retry_and_stale_tickets() {
    let mut auto = Autosave::default();
    for t in 0..100 {
        auto.mark_dirty(10 * t);
    }
    assert!(auto.begin(4989, false).is_none());
    let saving = auto.begin(4990, false).unwrap();
    assert_eq!(saving.revision(), 100);
    auto.mark_dirty(5000);
    assert!(auto.begin(10000, true).is_none());
    assert!(auto.finish(saving, 10000, true));
    assert_eq!(auto.saved_revision(), 100);
    assert_eq!(auto.last_saved_at(), Some(10000));
    let next = auto.begin(10000, true).unwrap();
    assert!(!auto.finish(next, 10001, false));
    assert_eq!(auto.state(), State::Error);
    assert!(auto.pending());
    assert!(auto.begin(130001, false).is_none());
    let retry = auto.begin(130002, true).unwrap();
    assert!(!auto.finish(next, 130003, true));
    assert!(auto.finish(retry, 130004, true));
    assert_eq!(auto.state(), State::Saved);
    assert!(!auto.pending());
    auto.reset();
    for t in 0..30 {
        auto.mark_dirty(1000 * t);
    }
    assert_eq!(auto.due(), Some(30000));
    let old = auto.begin(30000, false).unwrap();
    auto.reset();
    auto.mark_dirty(30001);
    assert!(!auto.current(old));
    assert!(auto.begin(30002, true).is_none());
    assert!(!auto.finish(old, 30003, true));
    assert_eq!(auto.saved_revision(), 0);
    assert!(auto.pending());
    let old = auto.begin(30004, true).unwrap();
    auto.stop();
    assert!(!auto.current(old));
    assert!(!auto.finish(old, 30005, true));
    assert_eq!(auto.state(), State::Stopped);
    assert!(auto.begin(90004, true).is_none());
}

use oficina_project_probe::recovery::writer::{
    access, file_title, suggested_filename, Access, Effect, Outcome, Permission, Reply, Step,
    Writer,
};

fn run_step(writer: &mut Writer, id: u32, expected: Step, reply: Reply) {
    let Some(Effect::Run {
        id: request, step, ..
    }) = writer.poll(true)
    else {
        panic!("missing {expected:?}")
    };
    assert_eq!(request, id);
    assert_eq!(step, expected);
    assert_eq!(writer.poll(true), None);
    writer.reply(id, step, reply).unwrap();
}

fn end(writer: &mut Writer, id: u32, current: bool) -> Outcome {
    let Some(Effect::Finished {
        id: request,
        outcome,
    }) = writer.poll(current)
    else {
        panic!("unexpected write")
    };
    assert_eq!(request, id);
    outcome
}

#[test]
fn explicit_open_asks_once_and_titles_never_grant_a_path() {
    assert_eq!(access(Permission::Prompt, true), Access::Ask);
    assert_eq!(access(Permission::Prompt, false), Access::ReadOnly);
    assert_eq!(access(Permission::Denied, true), Access::ReadOnly);
    assert_eq!(access(Permission::Granted, false), Access::Allow);
    for (path, title) in [
        (r"C:\Projeto\Peça revisada.ofcam", "Peça revisada"),
        ("Suporte.OFCAM", "Suporte"),
        ("out.json", "out"),
        (".ofcam", "Projeto CAM"),
        ("", "Projeto CAM"),
    ] {
        assert_eq!(file_title(path, "Projeto CAM"), title);
    }
    assert_eq!(file_title(&"🛠".repeat(65), "").encode_utf16().count(), 120);
    assert_eq!(
        suggested_filename("Cruz: São José / teste?"),
        "Cruz- São José - teste-.ofcam"
    );
    assert_eq!(suggested_filename("  Peça.ofcam  "), "Peça.ofcam");
    assert_eq!(suggested_filename("..."), "Projeto CAM.ofcam");
    assert_eq!(suggested_filename(&"A".repeat(200)).len(), 160);
}

#[test]
fn queued_writes_keep_order_across_failures_and_reject_old_receipts() {
    let mut writer = Writer::default();
    let first = writer.enqueue(sample(1), false, false, None).unwrap();
    let second = writer.enqueue(sample(2), true, false, None).unwrap();
    let last = writer.enqueue(sample(3), false, false, None).unwrap();
    assert_eq!(writer.head(), Some(first));
    run_step(&mut writer, first, Step::Recover, Reply::Applied);
    assert!(end(&mut writer, first, true).notify);
    run_step(
        &mut writer,
        second,
        Step::Query,
        Reply::Permission(Permission::Prompt),
    );
    assert_eq!(
        writer.poll(true),
        Some(Effect::Run {
            id: second,
            step: Step::Recover,
            use_destination: false
        })
    );
    assert_eq!(
        writer.reply(first, Step::Recover, Reply::Applied),
        Err(Error::Operation)
    );
    writer
        .reply(
            second,
            Step::Recover,
            Reply::Failed("QuotaExceededError".into()),
        )
        .unwrap();
    let outcome = end(&mut writer, second, true);
    assert_eq!(outcome.failure(), Some("NotAllowedError"));
    assert!(!outcome.notify);
    run_step(&mut writer, last, Step::Recover, Reply::Applied);
    assert!(end(&mut writer, last, true).recovery_saved);
    assert_eq!(writer.head(), None);
}

#[test]
fn failed_write_or_close_aborts_and_save_as_restores_previous_document() {
    for failure in [Step::Write, Step::Close] {
        let mut writer = Writer::default();
        let id = writer
            .enqueue(
                sample(2),
                true,
                true,
                Some(("old.ofcam".into(), "original".into())),
            )
            .unwrap();
        run_step(
            &mut writer,
            id,
            Step::Query,
            Reply::Permission(Permission::Prompt),
        );
        run_step(
            &mut writer,
            id,
            Step::Request,
            Reply::Permission(Permission::Granted),
        );
        run_step(&mut writer, id, Step::Create, Reply::Applied);
        if failure == Step::Close {
            run_step(&mut writer, id, Step::Write, Reply::Applied);
        }
        assert_eq!(writer.record(id).unwrap().raw, "project 2");
        run_step(
            &mut writer,
            id,
            failure,
            Reply::Failed("QuotaExceededError".into()),
        );
        run_step(
            &mut writer,
            id,
            Step::Abort,
            Reply::Failed("AbortError".into()),
        );
        assert_eq!(
            writer.poll(true),
            Some(Effect::Run {
                id,
                step: Step::Recover,
                use_destination: false
            })
        );
        let record = writer.record(id).unwrap();
        assert_eq!(record.raw, "original");
        assert_eq!(record.name, "old.ofcam");
        assert_eq!(record.slot(), "s2");
        writer.reply(id, Step::Recover, Reply::Applied).unwrap();
        let outcome = end(&mut writer, id, true);
        assert_eq!(outcome.file_error.as_deref(), Some("QuotaExceededError"));
        assert!(!outcome.file_saved && outcome.recovery_saved && outcome.notify);
        assert_eq!(outcome.failure(), None);
    }
}

#[test]
fn session_changes_before_dispatch_after_close_and_during_recovery() {
    let mut writer = Writer::default();
    let id = writer.enqueue(sample(1), true, false, None).unwrap();
    assert_eq!(writer.poll(false), Some(Effect::Stale { id }));
    for after_close in [true, false] {
        let id = writer.enqueue(sample(2), true, true, None).unwrap();
        run_step(
            &mut writer,
            id,
            Step::Query,
            Reply::Permission(Permission::Granted),
        );
        run_step(&mut writer, id, Step::Create, Reply::Applied);
        run_step(&mut writer, id, Step::Write, Reply::Applied);
        run_step(&mut writer, id, Step::Close, Reply::Applied);
        if !after_close {
            assert_eq!(
                writer.poll(true),
                Some(Effect::Run {
                    id,
                    step: Step::Recover,
                    use_destination: true
                })
            );
            writer.reply(id, Step::Recover, Reply::Applied).unwrap();
        }
        let outcome = end(&mut writer, id, false);
        assert!(outcome.file_saved && !outcome.notify);
        assert_eq!(outcome.recovery_saved, !after_close);
    }
}

#[test]
fn autosave_rechecks_permission_and_never_prompts_after_revocation() {
    let profile = Profile::new();
    let db = profile.restart();
    let mut writer = Writer::default();
    let mut saves = Autosave::default();
    saves.mark_dirty(1);
    let ticket = saves.begin(4001, false).unwrap();
    let id = writer.enqueue(sample(10), true, false, None).unwrap();
    run_step(
        &mut writer,
        id,
        Step::Query,
        Reply::Permission(Permission::Granted),
    );
    for step in [Step::Create, Step::Write, Step::Close] {
        run_step(&mut writer, id, step, Reply::Applied);
    }
    run_step(
        &mut writer,
        id,
        Step::Recover,
        Reply::Failed("QuotaExceededError".into()),
    );
    let outcome = end(&mut writer, id, true);
    assert!(outcome.file_saved && !outcome.recovery_saved && !outcome.notify);
    assert!(saves.finish(ticket, 4002, outcome.failure().is_none()));
    saves.mark_dirty(4010);
    let ticket = saves.begin(8010, false).unwrap();
    let id = writer.enqueue(sample(11), true, false, None).unwrap();
    run_step(
        &mut writer,
        id,
        Step::Query,
        Reply::Permission(Permission::Denied),
    );
    assert_eq!(
        writer.poll(true),
        Some(Effect::Run {
            id,
            step: Step::Recover,
            use_destination: false
        })
    );
    db.save(writer.record(id).unwrap()).unwrap();
    writer.reply(id, Step::Recover, Reply::Applied).unwrap();
    let outcome = end(&mut writer, id, true);
    assert!(!outcome.file_saved && outcome.recovery_saved && outcome.notify);
    assert!(saves.finish(ticket, 8011, outcome.failure().is_none()));
    assert_eq!(profile.restart().read(None).unwrap(), Some(sample(11)));
}

#[test]
fn native_links_survive_only_in_local_storage_and_never_create_grants() {
    use oficina_project_probe::recovery::desktop::{Links, Locator};
    let p = Profile::new();
    let record = sample(1);
    let links = Links {
        project: Some(Locator {
            path: r"C:\unselected\Peça.ofcam".into(),
            name: "Peça.ofcam".into(),
        }),
        source: Some(Locator {
            path: r"C:\unselected\origem.stl".into(),
            name: "origem.stl".into(),
        }),
    };
    p.restart().save_with_links(&record, &links).unwrap();
    let (recovered, local) = p.restart().read_with_links(None).unwrap().unwrap();
    assert_eq!(recovered, record);
    assert_eq!(links, local);
    assert!(recovered.value()["projectHandle"].is_null());
    assert!(recovered.value()["sourceHandle"].is_null());
    assert!(!p.0.join("file-access.json").exists());
    let index = fs::read_to_string(p.0.join("recovery-index.json")).unwrap();
    assert!(!index.contains("Handle"));
    assert!(!index.contains("unselected"));
    #[cfg(windows)]
    if p.0.join("recovery-tab-S1.json").exists() {
        let mut other = sample(2);
        other.slot_id = Some("S1".into());
        assert_eq!(p.restart().save(&other), Err(Error::Data));
        assert_eq!(p.restart().remove(Some("S1")), Err(Error::Data));
        assert_eq!(p.restart().read(Some("S1")), Err(Error::Data));
        assert_eq!(p.restart().read(Some("s1")).unwrap(), Some(record));
    }
}

#[test]
fn saved_project_message_distinguishes_file_download_and_failed_permissions() {
    use oficina_project_probe::recovery::writer::STATUS_KEYS;
    let mut result = Outcome::default();
    let status = |out: &Outcome, automatic| out.message(automatic, "19:05", |key| key);
    assert!(status(&result, true).is_none());
    result.file_saved = true;
    assert_eq!(
        status(&result, true).as_deref(),
        Some("Salvo automaticamente no arquivo · 19:05")
    );
    result.recovery_error = Some("AbortError".into());
    assert_eq!(
        status(&result, false).as_deref(),
        Some("Projeto salvo no arquivo · 19:05 · cópia no navegador indisponível.")
    );
    result.file_saved = false;
    result.recovery_error = None;
    result.recovery_saved = true;
    assert_eq!(status(&result,true).unwrap(),
        "Recuperação salva neste navegador · 19:05. O arquivo baixado só é atualizado ao clicar em Salvar projeto.");
    result.file_error = Some("NotAllowedError".into());
    let expected = concat!(
        "Recuperação salva neste navegador · 19:05. ",
        "O arquivo não foi atualizado. Clique em Salvar projeto para tentar novamente."
    );
    assert_eq!(status(&result, true).as_deref(), Some(expected));
    let translated = result.message(false, "7:05 PM", |key| {
        if key == STATUS_KEYS[3] {
            "Recovery copy saved in this browser"
        } else {
            assert_eq!(key, STATUS_KEYS[4]);
            "The file was not updated. Click Save project to try again."
        }
    });
    assert_eq!(translated.unwrap(),
        "Recovery copy saved in this browser · 7:05 PM. The file was not updated. Click Save project to try again.");
}
