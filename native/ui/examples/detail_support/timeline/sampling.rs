//! Deterministic clock input for the isolated comparison only. No expected
//! times, safety events, poses or heights are accepted. Each batch reports
//! all published states but only redraws the scene after its final tick.
use super::{Kind, Player};
impl Player {
    /// Only the isolated assembly with a captured clock accepts a longer prefix.
    /// Prepare before the first seek. No pause, pose or result is an input.
    pub fn prepare_resume(&mut self, feeds: &[f64]) {
        assert!(self.transport.manual && !self.playing() && self.assembly.is_some());
        let c = self.scene.cursor.take().unwrap();
        assert_eq!(c.time(), 0.);
        assert_eq!(self.scene.playback.grid().cells, [288, 288]);
        self.scene.cursor = Some(
            self.assembly
                .as_mut()
                .unwrap()
                .bind_feeds(c, feeds)
                .expect("checked whole-assembly linear feed sequence"),
        );
        self.transport.context.request_repaint();
    }
    pub fn control_clock(&mut self, manual: bool) {
        assert!(!self.transport.clock.playing());
        self.transport.manual = manual;
    }
    pub fn playing(&self) -> bool {
        self.transport.clock.playing()
    }
    pub fn play_boxes(&self) -> Vec<f64> {
        let r = self.transport.play_box;
        let mut v = vec![
            r.left() as f64,
            r.top() as f64,
            r.width() as f64,
            r.height() as f64,
        ];
        v.extend(&self.values[12..16]);
        v.extend(&self.values[..4]);
        v.push(self.values[36]);
        v.push(f64::from(self.transport.speed));
        v
    }
    pub fn playback_metrics(&self) -> Vec<f64> {
        let c = self.scene.cursor.as_ref().unwrap();
        let m = self.scene.playback.material();
        let clock = &self.transport.clock;
        let event = c.contact();
        let kind = match c.kind() {
            Kind::Ready => 0.,
            Kind::Dwell => 1.,
            Kind::Plunge => 2.,
            Kind::Cut => 3.,
        };
        let [x, y, z] = c.position();
        vec![
            clock.target(),
            clock.last_ms(),
            c.time(),
            f64::from(clock.playing()),
            f64::from(c.paused()),
            kind,
            c.index() as f64,
            x,
            y,
            z,
            m.revision() as f64,
            m.removed(),
            f64::from(self.readout.progress),
            event.map_or(-1., |v| f64::from(v.collision)),
            event.map_or(-1., |v| v.fraction),
            event.map_or(-1., |v| v.gap),
            f64::from(self.transport.speed),
        ]
    }
    pub fn play_labels(&self) -> String {
        let t = &self.readout;
        [
            t.time.as_str(),
            &t.position,
            &t.volume,
            &t.state,
            t.play,
            t.alert_title,
            &t.alert_hit,
            &t.percent,
            t.contact.as_deref().unwrap_or(""),
        ]
        .join("\t")
    }
    /// Directed test of the worker boundary. This signal is independent
    /// of device, geometry, host time and the expected simulation output.
    pub fn sample_cursor_yield(&mut self, now_ms: f64) -> (Vec<f64>, String) {
        if !self.transport.manual || !self.playing() {
            self.refuse(super::transport::Refusal::InactiveClock);
            return (Vec::new(), String::new());
        }
        let t = &mut self.transport;
        if let Err(e) = t.clock.cursor_yielded(
            self.scene.cursor.as_mut().unwrap(),
            self.duration,
            now_ms,
            f64::from(t.speed),
        ) {
            self.refuse(super::transport::Refusal::Clock(e));
            return (Vec::new(), String::new());
        }
        self.describe();
        self.transport.context.request_repaint();
        (self.playback_metrics(), format!("{}\n", self.play_labels()))
    }

    pub fn sample_ticks(&mut self, times: &[f64]) -> (Vec<f64>, String) {
        if !self.transport.manual || !self.playing() {
            self.refuse(super::transport::Refusal::InactiveClock);
            return (Vec::new(), String::new());
        }
        let mut out = Vec::new();
        let mut rows = String::new();
        let mut previous = self.heights().to_vec();
        let mut revision = self.scene.playback.material().revision();
        for &now in times {
            if !self.playing() {
                self.refuse(super::transport::Refusal::InactiveClock);
                break;
            }
            self.step(now);
            if self.transport.refusal.is_some() {
                break;
            }
            out.extend(self.playback_metrics());
            rows.push_str(&self.play_labels());
            rows.push('\n');
            let at = out.len();
            out.push(0.);
            let next = self.scene.playback.material().revision();
            if revision != next {
                for (i, (old, &value)) in previous.iter_mut().zip(self.heights()).enumerate() {
                    if old.to_bits() != value.to_bits() {
                        out.extend([i as f64, value]);
                        *old = value;
                    }
                }
                out[at] = ((out.len() - at - 1) / 2) as f64;
                revision = next;
            }
        }
        self.transport.context.request_repaint();
        (out, rows)
    }
}
