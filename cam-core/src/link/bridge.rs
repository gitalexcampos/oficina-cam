use super::{link_duration, link_motion, Machine, MACHINE};
use crate::kernels::scoped;

/// Time of a move that stops at both ends. The link grid is `LinkReplay`.
pub struct LinkMotion(Option<Machine>);

impl LinkMotion {
    /// Feed, rapid and acceleration, then the feeds and accelerations per axis.
    pub fn new(limits: [f64; 3], feeds: [f64; 3], accels: [f64; 3]) -> Self {
        let mut state = None;
        scoped(&MACHINE, &mut state, || {
            let ([feed, rapid, accel], [fx, fy, fz], [ax, ay, az]) = (limits, feeds, accels);
            link_motion(feed, rapid, accel, fx, fy, fz, ax, ay, az)
        });
        Self(state)
    }
    /// `length` is the three-term `Math.hypot` of the caller.
    pub fn duration(&mut self, delta: [f64; 3], length: f64, feed: f64, rapid: bool) -> f64 {
        let [dx, dy, dz] = delta;
        scoped(&MACHINE, &mut self.0, || {
            link_duration(dx, dy, dz, length, feed, rapid)
        })
    }
}
