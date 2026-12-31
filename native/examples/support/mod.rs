//! Local differential test vocabulary shared by the two test adapters.
mod assembly;
mod region_grid;
mod whole_grid;
use oficina_parity::editor::layout::{
    move_tablet_shortcut, tablet_layout, tablet_shortcut_ids, Preference,
};
use oficina_parity::editor::operation::{operation_state, OperationFacts};

fn list(raw: &str) -> Vec<&str> {
    raw.split(',').filter(|s| !s.is_empty()).collect()
}

pub fn compare(line: &str) -> String {
    let values: Vec<_> = line.split('\t').collect();
    let flag = |i: usize| values[i] == "1";
    let option = |i: usize| (values[i] != "-").then_some(values[i]);
    match values[0] {
        "playback" => {
            use oficina_parity::editor::playback_target::{playback_target, tick_dt};
            let read = |i: usize| values[i].parse::<f64>().unwrap();
            let mut last = read(1);
            let dt = tick_dt(&mut last, read(2));
            let mut called = 0;
            let mut index = |dt| {
                called += 1;
                dt / 2.
            };
            let output = playback_target(
                read(3),
                read(4),
                read(5),
                flag(6),
                dt,
                read(7),
                if flag(8) { Some(&mut index) } else { None },
            );
            format!("{last} {dt} {output} {called}")
        }
        "whole_grid" => whole_grid::compare(&values),
        "region_grid" => region_grid::compare(&values),
        "region_view" => assembly::camera(&values),
        "region" => assembly::bounds(&values),
        "selector" => assembly::selector(&values),
        "layout" => {
            let pref = match values[4] {
                "classic" => Preference::Classic,
                "tablet" => Preference::Tablet,
                "auto" => Preference::Auto,
                _ => panic!("invalid layout"),
            };
            let width = values[2].parse().unwrap();
            let height = values[3].parse().unwrap();
            let s = tablet_layout(flag(1), width, height, pref);
            format!("{} {} {} {}", s.active, s.narrow, s.short, s.editor)
        }
        "shortcuts" => {
            let saved = option(1).map(list);
            let known = list(values[2]);
            tablet_shortcut_ids(saved.as_deref(), &known).join(",")
        }
        "move" => {
            let ids = list(values[1]);
            move_tablet_shortcut(&ids, values[2], flag(3), option(4)).join(",")
        }
        "state" => {
            let facts = OperationFacts {
                running: flag(1),
                collision_blocked: flag(2),
                needs_area_review: flag(3),
                reviewing: flag(4),
                edited: flag(5),
                has_paths: flag(6),
                stale_reason: option(7),
                calculation_failure: option(8),
            };
            let mut called = 0;
            let state = operation_state(&facts, || {
                called += 1;
                flag(9)
            });
            format!("{} {}", state.key(), called)
        }
        _ => panic!("invalid test case"),
    }
}
