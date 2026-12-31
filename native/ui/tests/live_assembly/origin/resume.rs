//! A single explicit Continue with the stock-origin picker open. Feed
//! recorded host times only while the actual player requests frames.
use super::*;

fn input(dir: &Path, mode: &str, ext: &str) -> Vec<f64> {
    let data = fs::read_to_string(dir.join(format!("{mode}.{ext}"))).unwrap();
    let values: Vec<f64> = data
        .split_whitespace()
        .map(|s| s.parse().unwrap())
        .collect();
    assert!(values.iter().all(|x| x.is_finite()));
    values
}

pub(super) fn prepare(h: &mut Live<'_>, dir: &Path, mode: &str) {
    let feeds = input(dir, mode, "feeds");
    let p = h.state_mut().as_mut().unwrap();
    p.control_clock(true);
    p.prepare_resume(&feeds);
}

fn capture(
    h: &mut Live<'_>,
    dir: &Path,
    mode: &str,
    probe: &RefCell<Probe>,
    i: usize,
    file: &mut File,
) -> Vec<f64> {
    let (v, labels, stock) = {
        let p = probe.borrow();
        let player = p.player().unwrap();
        assert!(player.playback_refusal().is_empty());
        (
            p.resume_row(),
            player.play_labels(),
            player.heights().to_vec(),
        )
    };
    assert_eq!(v.len(), 36);
    assert_eq!(v[32..35], [4., 7., 1.]);
    assert_eq!(v[13], 1.);
    assert_eq!(v[4] + v[35], 1.);
    assert_eq!(v[3], v[35]);
    let name = format!("{mode}-continuation-{i}.native");
    let line = v.iter().map(f64::to_string).collect::<Vec<_>>().join(" ");
    writeln!(file, "{line}\t{labels}").unwrap();
    assert_eq!(stock.len(), 288 * 288);
    File::create_new(dir.join(format!("{name}.bin")))
        .unwrap()
        .write_all(
            &stock
                .iter()
                .flat_map(|v| v.to_le_bytes())
                .collect::<Vec<_>>(),
        )
        .unwrap();
    if v[4] == 1. {
        let mut image = File::create_new(dir.join(format!("{name}.png"))).unwrap();
        h.render()
            .unwrap()
            .write_to(&mut image, image::ImageFormat::Png)
            .unwrap();
    }
    println!(
        "{mode} {i} target {} time {} playing {} stock {} focus {}",
        v[0], v[2], v[3], v[10], v[25]
    );
    v
}

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>) {
    let tablet = mode != "classic";
    let ticks = input(dir, mode, "ticks");
    assert!(ticks.len() >= 2 && ticks[0] > 0. && ticks.windows(2).all(|w| w[1] > w[0]));
    let button = probe.borrow().toggle.unwrap().center();
    view_focus::hit_at(h, button, tablet);
    h.run_steps(3);
    let mut file = File::create_new(dir.join(format!("{mode}-continuation.native.txt"))).unwrap();
    let pick = capture(h, dir, mode, probe, 0, &mut file);
    assert_eq!(pick[2], 7.489671661366022);
    assert_eq!(pick[3..5], [0., 1.]);
    let at = pos2(
        (pick[17] + pick[19] / 2.) as f32,
        (pick[18] + pick[20] / 2.) as f32,
    );
    view_focus::hit_at(h, at, tablet);
    h.run_steps(3);
    let start = capture(h, dir, mode, probe, 1, &mut file);
    assert_eq!(start[3..5], [1., 0.]);
    assert_eq!(start[..3], pick[..3]);
    assert_eq!(start[5..17], pick[5..17]);
    // A separate, explicitly labelled worker-contract exercise. Never
    // infer a yield from profile, time, expected frame count or results.
    let yielded = env::var_os("OFICINA_ORIGIN_REBUILD").is_some();
    if yielded {
        File::create_new(dir.join(format!("{mode}-continuation.native.yield"))).unwrap();
    }
    for (n, now) in ticks.into_iter().enumerate() {
        let (data, labels) = {
            let mut owner = probe.borrow_mut();
            let player = owner.player_mut().unwrap();
            if yielded && n == 1 {
                player.sample_cursor_yield(now)
            } else {
                player.sample_ticks(&[now])
            }
        };
        h.run_steps(3);
        let row = capture(h, dir, mode, probe, n + 2, &mut file);
        assert_eq!(data[..17], row[..17]);
        assert_eq!(
            labels,
            format!("{}\n", probe.borrow().player().unwrap().play_labels())
        );
        if n == 0 {
            assert_eq!(row[2..17], start[2..17]);
        }
        if yielded && n == 1 {
            assert_eq!(row[2..17], start[2..17]);
            assert!(row[0] > row[2]);
            assert!(labels.contains("Atualizando material… · Corte em avanço"));
        }
        if row[4] == 1. {
            assert!(row[2] > pick[2] && row[2] < pick[2] + 0.1);
            assert_eq!(row[0], row[2]);
            assert_eq!(row[1], 0.);
            return;
        }
    }
    panic!("no second stop within the recorded frames")
}
