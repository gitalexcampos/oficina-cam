//! Draw and interact with a new stock layer on the actual first stop.
//! No expected projections or image data as input. This does not qualify
//! the separate camera controls or inspector of the complete app.
use super::*;
#[path = "origin/cube.rs"]
mod cube;
#[path = "origin/dock.rs"]
mod dock;
#[path = "origin/panel.rs"]
mod panel;
#[path = "origin/resume.rs"]
mod resume;
#[path = "origin/side.rs"]
mod side;
#[path = "origin/surface.rs"]
mod surface;
#[path = "origin/timeline.rs"]
mod timeline;
#[path = "origin/touch.rs"]
mod touch;
#[path = "origin/views.rs"]
mod views;
use detail_support::timeline::origin::Probe;
use std::{cell::RefCell, rc::Rc};

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, park: Pos2, probe: Rc<RefCell<Probe>>) {
    let tablet = mode != "classic";
    let selection = env::var("OFICINA_LIVE_PICKER");
    let continuation = selection.as_deref() == Ok("resume");
    let surface = matches!(
        selection.as_deref(),
        Ok("surface"
            | "motion"
            | "dismiss"
            | "touch"
            | "paused-touch"
            | "dock"
            | "tree"
            | "inspector"
            | "holder"
            | "light"
            | "material"
            | "finish"
            | "view"
            | "end"
            | "finish-resume"
            | "classic-inspector"
            | "classic-tree"
            | "machine"
            | "machine-finish"
            | "exit"
            | "editor-zero"
            | "reopen"
            | "editor-legend"
            | "editor-empty"
            | "editor-empty-input")
    );
    if continuation || surface {
        // The short seek fixture cannot offer Continue. Supply the same
        // qualified prefix and manual clock as the explicit resume test.
        resume::prepare(h, dir, mode);
    }
    let route = selection.as_deref().ok().and_then(panel::Route::parse);
    if let Some(panel) = route.filter(|p| p.needs_motion()) {
        panel::load_motion(h, dir, mode, panel);
    }
    move_to(h, park);
    playing::tab_to(h, true, |p| p.panel()[14] == 3.);
    key(h, Key::Home);
    focus(h, PROGRESS, false);
    key(h, Key::End);
    let before = metrics(h);
    assert_eq!(before[84..90], [1., 0., 288., 288., 1., 0.]);
    assert_eq!(h.state().as_ref().unwrap().play_boxes()[13], 1.);
    if continuation {
        return resume::run(h, dir, mode, &probe);
    }
    if let Some(panel) = route {
        return panel::run(h, dir, mode, &probe, panel);
    }
    if selection.as_deref() == Ok("dock") {
        return dock::run(h, dir, mode, &probe);
    }
    if selection.as_deref() == Ok("paused-touch") {
        return touch::paused(h, dir, mode, &probe);
    }
    if surface {
        return surface::run(h, dir, mode, &probe, selection.as_deref().unwrap());
    }
    let stock = h.state().as_ref().unwrap().heights().to_vec();
    if env::var("OFICINA_LIVE_PICKER").as_deref() == Ok("side") {
        return side::run(h, dir, mode, &probe);
    }
    if env::var("OFICINA_LIVE_PICKER").as_deref() == Ok("timeline") {
        return timeline::run(h, dir, mode, &probe);
    }
    if env::var("OFICINA_LIVE_PICKER").as_deref() == Ok("cube") {
        return cube::run(h, dir, mode, &probe);
    }
    if env::var("OFICINA_LIVE_PICKER").as_deref() == Ok("views") {
        return views::run(h, dir, mode, &probe);
    }
    let first = probe.borrow().toggle.unwrap();
    view_focus::hit_at(h, first.center(), tablet);
    let canvas = probe.borrow().layer.as_ref().unwrap().canvas;
    move_to(h, canvas.center());
    h.run_steps(2);
    let next;
    let centre;
    {
        let p = probe.borrow();
        let layer = p.layer.as_ref().unwrap();
        let player = p.player().unwrap();
        assert_eq!(player.live_metrics()[37..42], before[37..42]);
        assert!(player.heights() == stock);
        assert!(p.focus);
        next = p.toggle.unwrap();
        centre = layer.targets.bounds(13).unwrap().center();
        let mut data = File::create_new(dir.join(format!("{mode}-origin.txt"))).unwrap();
        let mut values = vec![
            canvas.width(),
            canvas.height(),
            p.over.map_or(-1., |n| n as f32),
        ];
        for rect in [first, next, p.above[0]]
            .into_iter()
            .chain((0..18).map(|i| layer.targets.bounds(i).unwrap()))
        {
            values.extend([rect.left(), rect.top(), rect.width(), rect.height()]);
        }
        let hint = p.hint.unwrap();
        for r in [hint.panel, hint.summary].into_iter().chain(hint.finish) {
            values.extend([r.left(), r.top(), r.width(), r.height()]);
        }
        writeln!(
            data,
            "{}",
            values
                .iter()
                .map(f32::to_string)
                .collect::<Vec<_>>()
                .join(" ")
        )
        .unwrap();
        let mut bytes = File::create_new(dir.join(format!("{mode}-origin.bin"))).unwrap();
        bytes
            .write_all(
                &stock
                    .iter()
                    .flat_map(|v| v.to_le_bytes())
                    .collect::<Vec<_>>(),
            )
            .unwrap();
    }
    let mut image = File::create_new(dir.join(format!("{mode}-origin.native.png"))).unwrap();
    h.render()
        .unwrap()
        .write_to(&mut image, image::ImageFormat::Png)
        .unwrap();
    view_focus::hit_at(h, next.center(), tablet);
    move_to(h, park);
    assert_eq!(metrics(h)[37..42], before[37..42]);
    assert!(h.state().as_ref().unwrap().heights() == stock);
    assert!(probe.borrow().layer.is_none() && probe.borrow().focus);
    view_focus::hit_at(h, first.center(), tablet);
    if tablet {
        let footer = probe.borrow().hint.unwrap().finish.unwrap().center();
        view_focus::hit_at(h, footer, true);
        move_to(h, park);
        assert_eq!(metrics(h)[37..42], before[37..42]);
        assert!(h.state().as_ref().unwrap().heights() == stock);
        assert!(!probe.borrow().focus && probe.borrow().layer.is_none());
        view_focus::hit_at(h, first.center(), true);
    }
    view_focus::hit_at(h, centre, tablet);
    let p = probe.borrow();
    let zero = p
        .confirmed
        .as_ref()
        .expect("confirmed through the actual handle")
        .origin
        .as_ref()
        .unwrap();
    assert_eq!(zero.position, [36., 36., -14.53082010059234]);
    assert!(p.player().is_none() && p.layer.is_none() && h.state().is_none());
    println!("{mode}: pause/pick/cancel/reopen/choose, previous stock unpublished");
}
