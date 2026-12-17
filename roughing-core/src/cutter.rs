//! Common radial profiles for playback and certified rest stock.
pub(crate) const FLAT: u32 = 0;
pub(crate) const BALL: u32 = 1;
pub(crate) const TAPER: u32 = 2;
pub(crate) const DRILL: u32 = 3;
pub(crate) const VBIT: u32 = 4;

pub(crate) struct Tool {
    pub(crate) kind: u32,
    pub(crate) radius: f64,
    pub(crate) tip: f64,
    pub(crate) tangent: f64,
    pub(crate) join_z: f64,
    pub(crate) slope: f64,
    pub(crate) drill_length: f64,
}

impl Tool {
    #[inline]
    pub(crate) fn offset(&self, d: f64) -> f64 {
        match self.kind {
            VBIT => ((d - self.tip) / self.slope).max(0.),
            DRILL => d / self.radius * self.drill_length,
            TAPER if d > self.tangent => self.join_z + (d - self.tangent) / self.slope,
            BALL | TAPER => self.tip - (self.tip * self.tip - d * d).max(0.).sqrt(),
            FLAT => 0.,
            _ => unreachable!(),
        }
    }
}
