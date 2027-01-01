//! Cross-read settings in the JS v1 envelope and the original order of keys.
use oficina_project_probe::document::settings::{
    recover, snapshot, Error, Settings, Storage, JOURNAL, KEYS,
};
use serde_json::{json, Value};
use std::{collections::BTreeMap, fs, path::Path, sync::OnceLock};
fn oracle() -> &'static Value {
    static V: OnceLock<Value> = OnceLock::new();
    V.get_or_init(|| {
        let r = std::process::Command::new("node")
            .arg("tests/parity/f4/settings.mjs")
            .current_dir(Path::new(env!("CARGO_MANIFEST_DIR")).join("../.."))
            .output()
            .unwrap();
        assert!(r.status.success(), "{}", String::from_utf8_lossy(&r.stderr));
        serde_json::from_str(
            std::str::from_utf8(&r.stdout)
                .unwrap()
                .split_once("F4_SETTINGS=")
                .unwrap()
                .1,
        )
        .unwrap()
    })
}
#[derive(Default)]
struct Memory {
    keys: BTreeMap<String, String>,
    writes: usize,
    fail: usize,
    offline: bool,
}
impl Memory {
    fn old() -> Self {
        let mut s = Self::default();
        for (k, v) in [
            (KEYS[9], "tr"),
            (KEYS[18], "[]"),
            ("project-recovery", "untouched"),
        ] {
            s.keys.insert(k.into(), v.into());
        }
        s
    }
}
impl Storage for Memory {
    fn get(&self, k: &str) -> Result<Option<String>, Error> {
        Ok(self.keys.get(k).cloned())
    }
    fn write(&mut self, k: &str, v: Option<&str>) -> Result<(), Error> {
        self.writes += 1;
        if self.writes == self.fail || (self.offline && self.writes >= self.fail) {
            return Err(Error::Read);
        }
        if let Some(v) = v {
            self.keys.insert(k.into(), v.into());
        } else {
            self.keys.remove(k);
        }
        Ok(())
    }
}
fn equal(a: &str, b: &str) {
    if a != b {
        let i = a
            .bytes()
            .zip(b.bytes())
            .position(|(x, y)| x != y)
            .unwrap_or(a.len().min(b.len()));
        panic!(
            "difference at {i}: {:?} / {:?}",
            a.get(i.saturating_sub(30)..(i + 60).min(a.len())),
            b.get(i.saturating_sub(30)..(i + 60).min(b.len()))
        );
    }
}
#[test]
fn full_backup_and_restore_keep_orphans_and_original_bytes() {
    for run in oracle()["runs"].as_array().unwrap() {
        let mut s = Memory::old();
        let before = snapshot(&s).unwrap();
        assert_eq!(before, run["before"]);
        let raw = run["raw"].as_str().unwrap();
        let backup = Settings::read(&format!("\u{feff}{raw}")).unwrap();
        assert_eq!(json!(backup.counts()), run["counts"]);
        equal(&backup.export().unwrap(), raw);
        backup.apply(&mut s, &before, |_| false).unwrap();
        equal(&snapshot(&s).unwrap(), run["after"].as_str().unwrap());
        assert_eq!(s.keys["project-recovery"], "untouched");
        let captured = Settings::capture(&mut s, "en").unwrap();
        let mut expected: Value = serde_json::from_str(raw).unwrap();
        expected["posts"] = json!([]);
        assert_eq!(
            serde_json::from_str::<Value>(&captured.export().unwrap()).unwrap(),
            expected
        );
    }
    for invalid in oracle()["invalids"].as_array().unwrap() {
        assert!(Settings::read(invalid.as_str().unwrap()).is_err());
    }
}
#[test]
fn stale_preview_and_each_of_the_26_failure_positions() {
    let backup = Settings::read(oracle()["runs"][0]["raw"].as_str().unwrap()).unwrap();
    for fail in 1..=26 {
        let mut s = Memory::old();
        let before = snapshot(&s).unwrap();
        assert_eq!(
            backup.apply(&mut s, "stale", |_| false),
            Err(Error::Changed)
        );
        assert_eq!(s.writes, 0);
        s.fail = fail;
        assert_eq!(
            backup.apply(&mut s, &before, |_| false),
            Err(if fail == 1 {
                Error::Prepare
            } else {
                Error::RolledBack
            })
        );
        assert_eq!(s.keys, Memory::old().keys);
    }
}
#[test]
fn all_journals_validate_whitelist_before_first_write() {
    let original: Vec<Value> = serde_json::from_str(&snapshot(&Memory::old()).unwrap()).unwrap();
    for (i, len) in [11, 12, 18, 19, 21, 23, 23, 24].into_iter().enumerate() {
        let mut s = Memory::default();
        let mut log = json!({"version":i+1,"before":&original[..len]});
        s.keys.insert(JOURNAL.into(), log.to_string());
        assert_eq!(recover(&mut s), Ok(true));
        assert_eq!(recover(&mut s), Ok(false));
        assert_eq!(s.keys[KEYS[9]], "tr");
        log["before"][0][0] = json!("project-recovery");
        s.keys.insert(JOURNAL.into(), log.to_string());
        let n = s.writes;
        assert_eq!(recover(&mut s), Err(Error::RecoveryPending));
        assert_eq!(n, s.writes);
    }
}
#[test]
fn reopen_interrupted_journal_from_disk() {
    let backup = Settings::read(oracle()["runs"][1]["raw"].as_str().unwrap()).unwrap();
    let mut s = Memory::old();
    s.offline = true;
    s.fail = 4;
    let before = snapshot(&s).unwrap();
    assert_eq!(
        backup.apply(&mut s, &before, |_| false),
        Err(Error::RecoveryPending)
    );
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../artifacts/131");
    let file = dir.join(format!(
        "f4-settings-{}-{}.json",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    let mut output = fs::File::create_new(&file).unwrap();
    serde_json::to_writer(&mut output, &s.keys).unwrap();
    output.sync_all().unwrap();
    drop(output);
    drop(s);
    let mut next = Memory {
        keys: serde_json::from_slice(&fs::read(&file).unwrap()).unwrap(),
        ..Default::default()
    };
    assert_eq!(recover(&mut next), Ok(true));
    assert_eq!(next.keys, Memory::old().keys);
    fs::remove_file(file).unwrap();
}
