//! Tab-separated test adapter. Only the fixtures use this wire format.
use oficina_parity::cam::assembly_region::{region, Part, Region, RegionError};
use oficina_parity::editor::assembly_region::{
    update, Display, Labels, RegionView, Simulation, View,
};

use oficina_parity::editor::gestures::Projection;

pub(super) fn selector(v: &[&str]) -> String {
    let region = Region {
        id: v[3],
        bounds: [0.; 4],
    };
    let sim = match v[2] {
        "none" => Simulation::Missing,
        "whole" => Simulation::Whole,
        "detail" => Simulation::Detail(&region),
        _ => panic!("fixture state"),
    };
    let labels = Labels {
        title: v[4],
        entire: v[5],
        hint: v[6],
    };
    let parts: Vec<_> = v[7..].chunks_exact(2).map(|p| (p[0], p[1])).collect();
    let Some(patch) = update(v[1] == "1", sim, &parts, labels) else {
        return "untouched".into();
    };
    let mut out = vec![
        patch.quality_hidden.to_string(),
        patch.selector.is_none().to_string(),
    ];
    if let Some(s) = patch.selector {
        out.extend([
            s.title.into(),
            s.hint_hidden.to_string(),
            s.hint.into(),
            s.selected.into(),
        ]);
        for (id, label) in s.options {
            out.extend([id.to_string(), label]);
        }
    }
    out.join("\t")
}

fn xyz(value: &str) -> [f64; 3] {
    let mut numbers = value.split(',').map(|s| s.parse().unwrap());
    std::array::from_fn(|_| numbers.next().unwrap())
}

pub(super) fn bounds(v: &[&str]) -> String {
    let parts: Vec<_> = v[5..]
        .chunks_exact(3)
        .map(|p| Part {
            id: p[0],
            min: xyz(p[1]),
            max: xyz(p[2]),
        })
        .collect();
    let radii = v[4]
        .split(',')
        .filter(|s| !s.is_empty())
        .map(|s| s.parse::<f64>());
    match region(v[1], &parts, xyz(v[2]), xyz(v[3]), radii) {
        Ok(None) => "whole".into(),
        Ok(Some(r)) => {
            let [x0, x1, y0, y1] = r.bounds;
            format!("{}\t{x0}\t{x1}\t{y0}\t{y1}", r.id)
        }
        Err(RegionError::InvalidLayout) => "assembly.invalidLayout".into(),
        Err(RegionError::Profile(_)) => panic!("invalid fixture radius"),
    }
}

fn view(s: &str) -> View {
    let fields: Vec<_> = s.split(',').collect();
    let [zoom, pan_x, pan_y] = xyz(s);
    let display = match fields[3] {
        "model" => Display::Model,
        "stock" => Display::Stock,
        _ => panic!("fixture display"),
    };
    View {
        projection: Projection { zoom, pan_x, pan_y },
        display,
    }
}

fn encode(view: View) -> String {
    let Projection { zoom, pan_x, pan_y } = view.projection;
    let display = match view.display {
        Display::Stock => "stock",
        Display::Model => "model",
    };
    format!("{zoom},{pan_x},{pan_y},{display}")
}

pub(super) fn camera(v: &[&str]) -> String {
    let part = |i: usize| Region {
        id: v[i],
        bounds: [0.; 4],
    };
    let old = part(1);
    let next = part(2);
    let sim = if old.id.is_empty() {
        Simulation::Whole
    } else {
        Simulation::Detail(&old)
    };
    let input = RegionView {
        active: view(v[3]),
        whole: (v[4] != "-").then(|| view(v[4])),
    };
    let out = input.after_switch(sim, (!next.id.is_empty()).then_some(&next));
    let saved = out.whole.map(encode).unwrap_or_else(|| "-".to_owned());
    format!("{}\t{saved}", encode(out.active))
}
