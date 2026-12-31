//! Regression adapter for the resolved program, not production controls.
//! The fixture asks for reset and a second seek. No contact is acknowledged.
use super::{pause, DetailPlayback};
use oficina_parity::editor::detail_readout::{detail_readout, DetailReadout, ReadoutState};
use std::cell::Cell;

#[derive(Default)]
pub struct Report {
    pub lines: Vec<String>,
    pub reset: Vec<f64>,
    pub message: Option<String>,
    pub rect: Cell<Option<egui::Rect>>,
}

pub(super) fn values(
    s: &DetailPlayback,
    duration: f64,
    initial: [f64; 3],
    hit: Option<[f64; 6]>,
) -> DetailReadout {
    let (kind, t, pos) = match hit {
        Some([_, _, t, x, y, z]) => (ReadoutState::ShankPause, t, [x, y, z]),
        None => (ReadoutState::Ready, 0., initial),
    };
    detail_readout(kind, t, duration, pos, s.material().removed()).unwrap()
}
fn line(s: &DetailPlayback, v: &DetailReadout) -> String {
    [
        s.material().revision().to_string(),
        v.progress.to_string(),
        v.percent.clone(),
        v.time.clone(),
        v.position.clone(),
        v.volume.clone(),
        v.state.clone(),
        v.play.into(),
        v.alert_title.into(),
        v.alert_hit.clone(),
        v.contact.clone().unwrap_or_default(),
    ]
    .join("\t")
}

impl Report {
    pub fn record(
        s: &mut DetailPlayback,
        limits: [f64; 3],
        initial: [f64; 3],
        moves: &[f64],
        hit: Option<[f64; 6]>,
    ) -> Self {
        let [duration, top, radius] = limits;
        let first = values(s, duration, initial, hit);
        let mut result = Self {
            lines: vec![line(s, &first)],
            message: first.contact,
            ..Default::default()
        };
        if hit.is_some() {
            let before = s.material().heights().to_vec();
            let removed = s.material().removed();
            s.reset();
            result.reset = s.material().heights().to_vec();
            result
                .lines
                .push(line(s, &values(s, duration, initial, None)));
            let second = Some(pause::until_hit(s, top, radius, moves));
            assert_eq!(hit, second);
            assert_eq!(removed, s.material().removed());
            assert_eq!(before, s.material().heights());
            result
                .lines
                .push(line(s, &values(s, duration, initial, second)));
        }
        result
    }
    pub fn bounds(&self) -> Vec<f64> {
        self.rect.get().map_or_else(Vec::new, |r| {
            [r.min.x, r.min.y, r.width(), r.height()]
                .map(f64::from)
                .to_vec()
        })
    }
}
