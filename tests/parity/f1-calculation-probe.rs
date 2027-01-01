//! Scalar-only adapter shared by native and WebAssembly differential tests.
use oficina_parity::editor::{calculation::*, commands::Ticket};

fn context() -> Context {
    Context {
        session: Ticket::issue(),
        owner: Some(Ticket::issue()),
        generation: 3,
        allow_changes: true,
        aborted: false,
        expires_at: None,
        now: 100,
    }
}

fn target() -> Target {
    Target {
        project: "tab".into(),
        setup: "setup".into(),
        revision: 9,
    }
}

fn draft(revision: u64) -> Draft {
    Draft {
        target: target(),
        id: "proposal".into(),
        revision,
    }
}

fn state(s: State) -> &'static str {
    match s {
        State::Running => "running",
        State::Completed => "completed",
        State::Cancelled => "cancelled",
        State::Failed(_) => "failed",
    }
}

fn code<T>(r: Result<T, Refusal>) -> &'static str {
    r.err().map_or("ok", Refusal::code)
}

fn inspect(jobs: &mut Jobs, id: &Ticket, c: &Context) -> String {
    let info = match jobs.get(id, c) {
        Ok(info) => info,
        Err(e) => return e.code().to_owned(),
    };
    let failure = match info.state {
        State::Failed(e) => e.code(),
        _ => "-",
    };
    let mut text = format!(
        "{}/{}/{}/{}/{}/{}/{}/{}/{}/{}",
        state(info.state),
        info.progress_state(),
        info.phase,
        info.attempt,
        info.heartbeat,
        info.completed,
        info.target.revision,
        info.refresh_warning,
        failure,
        info.operations.len()
    );
    for row in info.operations {
        let phase = format!("{:?}", row.state).to_ascii_lowercase();
        let fraction = row
            .fraction
            .map_or_else(|| "-".to_string(), |f| f.to_string());
        text += &format!(";{}/{}/{}", row.id, phase, fraction);
        if let Some(e) = row.evidence {
            text += &format!(
                "/{}/{}/{}/{}/{}/{}/{}/{}",
                e.worker_generation,
                e.executor(),
                e.calls,
                e.completed,
                e.path_bytes,
                e.elapsed_ms,
                e.accepted,
                e.version.unwrap_or(0)
            );
        }
    }
    text
}

pub fn exercise(line: &str) -> String {
    let args: Vec<_> = line.split_whitespace().collect();
    let mode = args[0];
    let mut c = context();
    if mode == "expired" {
        c.expires_at = Some(106);
    }
    if mode == "default-owner" {
        c.owner = None;
    }
    if mode == "bad-generation" {
        c.generation = 0;
    }
    if mode == "blocked" {
        c.allow_changes = false;
    }
    if mode == "aborted" {
        c.aborted = true;
    }
    let mut jobs = Jobs::new(Limits {
        history: 2,
        max_ms: 30000,
        max_bytes: if mode == "budget" {
            args[1].parse().unwrap()
        } else {
            1024
        },
    })
    .unwrap();
    if mode == "bar" {
        let mut progress = ProgressBar::default();
        let mut seen = vec![];
        for value in &args[1..] {
            match *value {
                "clear" => progress.clear(),
                "half" => progress.update(None, 1., 2.),
                "none" => progress.update(None, 0., 0.),
                text => progress.update(Some(text.parse().unwrap()), 0., 0.),
            }
            seen.push(format!(
                "{}:{}",
                progress.visible,
                progress.value.unwrap_or(0.)
            ));
        }
        return seen.join("|");
    }
    if mode == "input" {
        let lease = jobs.reserve_input().unwrap();
        let busy = code(jobs.start(target(), &[(17, false)], None, &c));
        let worker = jobs.begin_worker(None, &c).unwrap();
        let next = jobs.reserve_input().unwrap();
        jobs.release_input(&lease);
        let valid = jobs.input_current(&next);
        jobs.release_input(&next);
        return format!("{busy}|{valid}|{}", jobs.current(&worker, &c));
    }
    let entries = [(17, false), (19, matches!(mode, "plunge" | "filter"))];
    let only = match mode {
        "filter" => Some(17),
        "empty" => Some(66),
        _ => None,
    };
    let id = match jobs.start(target(), &entries, only, &c) {
        Err(e) => return e.code().to_owned(),
        Ok(id) => id,
    };
    if mode == "preempt" {
        jobs.begin_worker(None, &c).unwrap();
    }
    if mode == "ack-owner" {
        c.owner = Some(Ticket::issue());
    }
    let launch = jobs.acknowledge(&id, mode != "deny", &c);
    if !launch {
        return inspect(&mut jobs, &id, &c);
    }
    let mut log = vec![code(jobs.start(target(), &entries, None, &c)).to_string()];
    if mode == "retention" {
        jobs.cancel(&id, &c).unwrap();
        let second = jobs.start(target(), &entries, None, &c).unwrap();
        jobs.cancel(&second, &c).unwrap();
        let third = jobs.start(target(), &entries, None, &c).unwrap();
        log.push(inspect(&mut jobs, &id, &c));
        log.push(inspect(&mut jobs, &second, &c));
        c.now += 1800000;
        log.push(inspect(&mut jobs, &second, &c));
        log.push(inspect(&mut jobs, &third, &c));
        return log.join("|");
    }
    let mut binding = draft(0);
    if mode == "bind" {
        binding.target.revision += 1;
    }
    log.push(code(jobs.bind(&id, binding, &c)).to_owned());
    if mode == "twice" {
        log.push(code(jobs.bind(&id, draft(0), &c)).to_owned());
    }
    let kernel = Kernel {
        calls: 5,
        completed: 4,
        available: Some(true),
        version: Some(1),
        fallback: None,
    };
    let mut w = jobs.begin_worker(Some(&id), &c).unwrap();
    for op in [17, 19] {
        if op == 19 && matches!(mode, "filter" | "partial" | "empty") {
            break;
        }
        if op == 19 {
            let old = w;
            w = jobs.begin_worker(Some(&id), &c).unwrap();
            jobs.stop(&old);
            log.push(code(jobs.result(&old, op, 1, kernel, &c)).to_owned());
        }
        c.now += 1;
        if mode != "unreported" {
            jobs.report(&id, op, 1.5, &c);
        }
        if mode == "raw" {
            jobs.report(&id, op, 0.25, &c);
        }
        c.now += 2;
        log.push(code(jobs.result(&w, op, 2, kernel, &c)).to_owned());
        if mode == "budget" {
            let triangles = args[2].parse().unwrap();
            let previous = args[3].parse().unwrap();
            log.push(code(jobs.check_input(&id, triangles, previous, &c)).to_owned());
        }
    }
    let original = c.clone();
    let mut impact = draft(1);
    let mut calculated = vec![17, 19];
    match mode {
        "owner" => c.owner = Some(Ticket::issue()),
        "session" => c.session = Ticket::issue(),
        "generation" => c.generation += 1,
        "revoke" => jobs.revoke(&id, c.now),
        "permissions" => c.allow_changes = false,
        "timeout" => c.now = 30100,
        "cancel" => {
            jobs.cancel(&id, &c).unwrap();
        }
        "draft" => impact.id = "other".to_string(),
        "draft-rev" => impact.revision = 2,
        "revision" => impact.target.revision += 1,
        "project" => impact.target.project = "other".into(),
        "setup" => impact.target.setup = "other".into(),
        "missing" => calculated.truncate(1),
        "stop" => jobs.stop(&w),
        "failure" => jobs.settle(&id, false, Some(Refusal::Conflict), &c),
        "settled" => jobs.settle(&id, false, None, &c),
        _ => {}
    }
    log.push(inspect(&mut jobs, &id, &c));
    let mut commits = 0;
    let publication = jobs.publish(&id, &impact, &calculated, &c, || {
        if mode == "commit" {
            return Err(Refusal::Conflict);
        }
        commits += 1;
        Ok(10)
    });
    log.push(code(publication).to_owned());
    if mode == "warning" {
        jobs.warn(&id);
    }
    let saved = Context {
        now: c.now,
        ..original
    };
    log.push(inspect(&mut jobs, &id, &saved));
    log.push(format!("{commits}/{}", jobs.current(&w, &c)));
    log.join("|")
}

#[cfg(not(test))]
fn response() -> String {
    include_str!(env!("OFICINA_CALCULATION_CASES"))
        .lines()
        .map(exercise)
        .collect::<Vec<_>>()
        .join("\n")
}

#[cfg(all(not(test), not(target_arch = "wasm32")))]
fn main() {
    print!("{}", response());
}

#[cfg(all(not(test), target_arch = "wasm32"))]
static RESULT: std::sync::OnceLock<String> = std::sync::OnceLock::new();
#[cfg(all(not(test), target_arch = "wasm32"))]
#[no_mangle]
pub extern "C" fn pointer() -> *const u8 {
    RESULT.get_or_init(response).as_ptr()
}
#[cfg(all(not(test), target_arch = "wasm32"))]
#[no_mangle]
pub extern "C" fn size() -> usize {
    RESULT.get_or_init(response).len()
}
