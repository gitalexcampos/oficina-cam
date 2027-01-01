//! FRT-09. Re-enter through Abrir with the fresh named copy produced by the save replay.
use super::*;

pub(super) fn check(root: &Path, out: &Path, profile: FaceProfile, copy: &[u8]) {
    let FaceProfile {
        mode, size, touch, ..
    } = profile;
    let inputs = root.join("save-dock");
    let mut h = command_harness(
        profile,
        &inputs,
        &root.join("project-oracle/sample"),
        CommandProbe::start_reopen,
        true,
    );
    let open = h.state().reopen.as_ref().unwrap().clone();
    let actions = fs::read_to_string(out.join(format!("{mode}.actions"))).unwrap();
    let mut log = String::new();
    for line in actions.lines() {
        let parts: Vec<_> = line.split_whitespace().collect();
        match parts.as_slice() {
            ["clean"] | ["cancelled", ..] => continue,
            ["opened", "file"] => open.borrow_mut().file(copy).unwrap(),
            ["scrolled", "wheel", x, y, "1200"] => wheel(&mut h, point(x, y, size), 1200.),
            ["project" | "chooser" | "done" | "returned", _, x, y] => {
                pointer(&mut h, point(x, y, size), touch)
            }
            _ => panic!("unknown action"),
        }
        h.run_steps(4);
        let stages = match parts[0] {
            "scrolled" => ["pending", "exclude", "include", "without"],
            "returned" => ["computed", "ready", "hide", "show"],
            _ => continue,
        };
        for (i, stage) in stages.iter().enumerate() {
            if i != 0 {
                let m = open.borrow().metrics();
                let [x, y] = if touch { [17., 22.] } else { [13.5, 18.5] };
                pointer(&mut h, pos2(m[44] as f32 + x, m[45] as f32 + y), touch);
                h.run_steps(4);
            }
            let flow = open.borrow();
            let labels = flow.labels();
            let mut text = labels.split('\t');
            let timing = text.nth(4).unwrap();
            let total = text.nth(5).unwrap();
            writeln!(log, "{stage}|{}|{timing}|{total}", flow.selection()).unwrap();
            let stem = out.join(format!("{mode}-{stage}.selection.native"));
            write_new(&stem.with_extension("native.ofcam"), &flow.bytes());
            write_new(&stem.with_extension("native.preview"), &flow.preview());
        }
    }
    write_new(
        &out.join(format!("{mode}.selection.native.txt")),
        log.as_bytes(),
    );
}
