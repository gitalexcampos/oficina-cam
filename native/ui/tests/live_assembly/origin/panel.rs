//! Only physical inputs and keys from the tablet reference enter the player.
use super::*;

#[path = "panel/classic.rs"]
mod classic;
#[path = "panel/classic_tree.rs"]
mod classic_tree;
#[path = "panel/editor_empty.rs"]
mod editor_empty;
#[path = "panel/editor_legend.rs"]
mod editor_legend;
#[path = "panel/editor_zero.rs"]
mod editor_zero;
#[path = "panel/exit.rs"]
mod exit;
#[path = "panel/machine.rs"]
mod machine;
#[path = "panel/reopen.rs"]
mod reopen;

#[path = "panel/finish_resume.rs"]
mod finish_resume;

fn drive(h: &mut Live<'_>, args: &[&str]) {
    let point = |x: &str, y: &str| pos2(x.parse().unwrap(), y.parse().unwrap());
    match args {
        ["tap", x, y] => view_focus::hit_at(h, point(x, y), true),
        ["key", "Shift+Tab"] => h.key_press_modifiers(Modifiers::SHIFT, Key::Tab),
        ["key", key] => h.key_press(Key::from_name(key).expect("recorded panel key")),
        ["drag", xy @ ..] => {
            assert_eq!(xy.len(), 8);
            for (i, p) in xy.chunks_exact(2).enumerate() {
                let phase = if i == 0 { 1 } else { 2 };
                touch::drive(
                    h,
                    format!("{phase} 0 1 {} {}", p[0], p[1]).split_whitespace(),
                );
            }
            touch::drive(h, format!("3 0 1 {} {}", xy[6], xy[7]).split_whitespace());
        }
        ["wheel", x, y, dy] => {
            move_to(h, point(x, y));
            h.input_mut().events.push(Event::MouseWheel {
                unit: egui::MouseWheelUnit::Point,
                phase: egui::TouchPhase::Move,
                source: egui::MouseWheelSource::Unknown,
                delta: vec2(0., -dy.parse::<f32>().unwrap()),
                modifiers: Modifiers::NONE,
            });
        }
        _ => panic!("unrecognized panel input: {args:?}"),
    }
}

#[derive(Clone, Copy)]
pub(super) enum Route {
    Tree,
    Inspector,
    Holder,
    Light,
    Material,
    Finish,
    View,
    End,
    FinishResume,
    ClassicInspector,
    ClassicTree,
    Machine,
    MachineFinish,
    Exit,
    EditorZero,
    Reopen,
    EditorLegend,
    EditorEmpty,
    EditorEmptyInput,
}

impl Route {
    pub fn parse(name: &str) -> Option<Self> {
        match name {
            "tree" => Some(Self::Tree),
            "inspector" => Some(Self::Inspector),
            "holder" => Some(Self::Holder),
            "light" => Some(Self::Light),
            "material" => Some(Self::Material),
            "finish" => Some(Self::Finish),
            "view" => Some(Self::View),
            "end" => Some(Self::End),
            "finish-resume" => Some(Self::FinishResume),
            "classic-inspector" => Some(Self::ClassicInspector),
            "classic-tree" => Some(Self::ClassicTree),
            "machine" => Some(Self::Machine),
            "machine-finish" => Some(Self::MachineFinish),
            "exit" => Some(Self::Exit),
            "editor-zero" => Some(Self::EditorZero),
            "reopen" => Some(Self::Reopen),
            "editor-legend" => Some(Self::EditorLegend),
            "editor-empty" => Some(Self::EditorEmpty),
            "editor-empty-input" => Some(Self::EditorEmptyInput),
            _ => None,
        }
    }
    pub fn needs_motion(self) -> bool {
        !matches!(self, Self::Tree)
    }
    fn format(self) -> (&'static str, usize, usize) {
        // Stem, number of portrait states and number of observed fields.
        match self {
            Self::Tree => ("tree", 13, 182),
            Self::Inspector => ("inspector", 10, 200),
            Self::Holder => ("holder", 22, 210),
            Self::Light => ("light", 38, 232),
            Self::Material => ("material", 29, 240),
            Self::Finish => ("finish", 4, 78),
            Self::View => ("view", 12, 97),
            Self::End => ("end", 10, 88),
            Self::FinishResume => ("finish-resume", 0, 27), // State count comes from the tape.
            Self::ClassicInspector => ("inspector", 19, 170),
            Self::ClassicTree => ("tree", 24, 199),
            Self::Machine => ("machine", 0, 214),
            Self::MachineFinish => ("machine-finish", 0, 214),
            Self::Exit => ("exit", 0, 69),
            Self::EditorZero => ("editor-zero", 8, 140),
            Self::Reopen => ("reopen", 8, 101),
            Self::EditorLegend => ("editor-legend", 15, 98),
            Self::EditorEmpty => ("editor-empty", 9, 128),
            Self::EditorEmptyInput => ("editor-empty-input", 20, 172),
        }
    }
}

pub(super) fn load_motion(h: &mut Live<'_>, dir: &Path, mode: &str, route: Route) {
    let (panel, ..) = route.format();
    let input = read_floats(dir, &format!("{mode}-motion.bin"));
    let player = h.state_mut().as_mut().unwrap();
    player
        .display_motion(&input)
        .expect("full simulation motion");
    let stem = if matches!(route, Route::EditorZero) {
        format!("{mode}-exit-close-button.native")
    } else if matches!(route, Route::Exit) {
        let action = env::var("OFICINA_EXIT").unwrap();
        assert!(matches!(action.as_str(), "close-button" | "escape"));
        format!("{mode}-{panel}-{action}.native")
    } else {
        format!("{mode}-{panel}.native")
    };
    let mut packed = File::create_new(dir.join(format!("{stem}.packed"))).unwrap();
    packed.write_all(player.packed_motion()).unwrap();

    let mesh_input = format!("{mode}-mesh.f64");
    if matches!(
        route,
        Route::View
            | Route::ClassicInspector
            | Route::ClassicTree
            | Route::Machine
            | Route::MachineFinish
            | Route::Exit
            | Route::EditorZero
            | Route::Reopen
            | Route::EditorLegend
            | Route::EditorEmpty
            | Route::EditorEmptyInput
    ) || matches!(route, Route::FinishResume) && dir.join(&mesh_input).is_file()
    {
        let input = read_floats(dir, &mesh_input);
        assert!(
            !input.is_empty() && input.len() % 9 == 0,
            "complete XYZ triangles"
        );
        let mesh = player.display_model(&input).expect("simulation STL");
        assert!(!mesh.is_empty());
        let mut out = File::create_new(dir.join(format!("{stem}.mesh"))).unwrap();
        out.write_all(&mesh).unwrap();
    }
}

fn read_floats(dir: &Path, name: &str) -> Vec<f64> {
    let raw = fs::read(dir.join(name)).unwrap();
    assert_eq!(raw.len() % 8, 0, "{name}");
    raw.chunks_exact(8)
        .map(|b| f64::from_le_bytes(b.try_into().unwrap()))
        .collect()
}

pub(super) fn run(h: &mut Live<'_>, dir: &Path, mode: &str, probe: &RefCell<Probe>, route: Route) {
    if matches!(route, Route::Exit) {
        return exit::run(h, dir, mode, probe);
    }
    if matches!(route, Route::EditorZero) {
        return editor_zero::run(h, dir, mode, probe);
    }
    if matches!(route, Route::EditorEmpty | Route::EditorEmptyInput) {
        return editor_empty::run(h, dir, mode, probe);
    }
    if matches!(route, Route::EditorLegend) {
        return editor_legend::run(h, dir, mode, probe);
    }
    if matches!(route, Route::Reopen) {
        return reopen::run(h, dir, mode, probe);
    }
    if matches!(route, Route::Machine | Route::MachineFinish) {
        return machine::run(h, dir, mode, probe, matches!(route, Route::MachineFinish));
    }
    if matches!(route, Route::ClassicTree) {
        return classic_tree::run(h, dir, mode, probe);
    }
    if matches!(route, Route::ClassicInspector) {
        return classic::run(h, dir, mode, probe);
    }
    assert_ne!(mode, "classic");
    if matches!(route, Route::FinishResume) {
        return finish_resume::run(h, dir, mode, probe);
    }
    let (panel, portrait_states, fields) = route.format();
    let stem = format!("{mode}-{panel}");
    let actions = fs::read_to_string(dir.join(format!("{stem}.actions"))).unwrap();
    let finish = matches!(route, Route::Finish);
    let end = matches!(route, Route::End);
    let stock = (!finish && !end).then(|| h.state().as_ref().unwrap().heights().to_vec());
    let mut file = File::create_new(dir.join(format!("{stem}.native.txt"))).unwrap();
    let extra = if mode == "landscape" {
        match route {
            Route::View => 2,
            Route::Tree | Route::Inspector | Route::Holder => 1,
            _ => 0,
        }
    } else {
        0
    };
    assert_eq!(actions.lines().count(), portrait_states + extra);
    for (i, line) in actions.lines().enumerate() {
        let mut tokens = line.split_whitespace();
        let state = tokens.next().unwrap();
        let args = tokens.collect::<Vec<_>>();
        if finish {
            match (i, state, args.as_slice()) {
                (0, "stop", [])
                | (1, "inspect-finish", ["tap", _, _])
                | (2, "quality-focus", ["key", "Shift+Tab"])
                | (3, "return-detailed", ["key", "ArrowUp"]) => {}
                _ => panic!("unexpected finish action: {line}"),
            }
        }
        if i == 0 {
            assert_eq!(state, "stop");
            assert!(args.is_empty());
        } else {
            drive(h, &args);
        }
        h.run_steps(4);
        {
            let origin = probe.borrow();
            let slot = h.state().as_ref();
            assert_ne!(slot.is_some(), origin.player().is_some());
            let player = origin.player().or(slot).unwrap();
            assert!(!player.playing() && player.playback_refusal().is_empty());
            let row = match route {
                Route::Tree => origin.tree_metrics(slot),
                Route::Inspector => origin.inspector_metrics(slot),
                Route::Holder => origin.holder_metrics(slot),
                Route::Light => origin.light_metrics(slot),
                Route::Material => origin.material_metrics(slot),
                Route::Finish => origin.finish_metrics(slot),
                Route::View => origin.view_metrics(slot),
                Route::End => origin.end_metrics(slot),
                Route::FinishResume
                | Route::ClassicInspector
                | Route::ClassicTree
                | Route::Machine
                | Route::MachineFinish
                | Route::Exit
                | Route::EditorZero
                | Route::Reopen
                | Route::EditorLegend
                | Route::EditorEmpty
                | Route::EditorEmptyInput => {
                    unreachable!("dedicated driver")
                }
            };
            assert_eq!(row.len(), fields, "{state}");
            let labels = if matches!(route, Route::View) {
                let stock = stock.as_ref().unwrap();
                assert!(
                    player
                        .heights()
                        .iter()
                        .map(|h| h.to_bits())
                        .eq(stock.iter().map(|h| h.to_bits())),
                    "{state}: material bits"
                );
                assert_eq!(
                    &row[2..5],
                    &[0., 1., 0.],
                    "{state}: play, pause, acknowledgment"
                );
                assert_eq!(row[9], 1., "{state}: collision");
                println!("{stem} {state} {:?}", &row[..10]);
                player.view_labels()
            } else if let Some(stock) = &stock {
                assert!(player.heights() == stock.as_slice());
                assert_eq!(&row[144..146], &[1., 0.]);
                assert_eq!(row[152], 1.);
                println!("{stem} {state} {:?} {:?}", &row[..5], &row[153..162]);
                player.labels()
            } else {
                // Refining stops again. Returning to detail leaves only a proximity warning.
                let paused = if matches!(state, "return-detailed" | "near-bottom") {
                    0.
                } else {
                    1.
                };
                assert_eq!(&row[4..6], &[paused, 0.], "{state}: paused, ack");
                let side = if matches!(state, "inspect-finish" | "quality-focus") {
                    576
                } else {
                    288
                };
                assert_eq!(player.heights().len(), side * side);
                write_stock(dir, &format!("{stem}-{state}"), player.heights());
                println!("{stem} {state} {:?}", &row[..6]);
                if end {
                    player.end_labels()
                } else {
                    player.finish_labels()
                }
            };
            writeln!(
                file,
                "{state}|{}|{labels}",
                row.iter().map(f64::to_string).collect::<Vec<_>>().join(" ")
            )
            .unwrap();
        }
        let mut image = File::create_new(dir.join(format!("{stem}-{state}.native.png"))).unwrap();
        h.render()
            .unwrap()
            .write_to(&mut image, image::ImageFormat::Png)
            .unwrap();
    }
    if let Some(stock) = stock {
        write_stock(dir, &stem, &stock);
    }
}

fn write_stock(dir: &Path, stem: &str, stock: &[f64]) {
    let mut raw = File::create_new(dir.join(format!("{stem}.native.bin"))).unwrap();
    raw.write_all(
        &stock
            .iter()
            .flat_map(|v| v.to_le_bytes())
            .collect::<Vec<_>>(),
    )
    .unwrap();
}
