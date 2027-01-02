//! arc-motion.js, G17 only. Test all sampled arc chords with the original
//! sagitta reserve. A lift or feed change terminates the candidate window.
use super::*;
use crate::machining::surface::arc::longest;

impl Level<'_> {
    pub(super) fn arcs(
        &mut self,
        row: &[XY],
        feeds: &[f64],
        blocked: &[bool],
        offset: usize,
        out: &mut Vec<Value>,
    ) -> Checked<()> {
        let limit = 0.02_f64.min(self.tol / 4.);
        let work: Vec<_> = row
            .iter()
            .map(|&p| self.origin.to_work(at(p, self.z)).map(round3))
            .collect();
        let mut start = 0;
        while start + 4 < row.len() {
            check(self.cancelled)?;
            if blocked[start + 1] {
                start += 1;
                continue;
            }
            let mut last = (row.len() - 1).min(start + 512);
            for i in start + 2..=last {
                if blocked[i] || feeds[i] != feeds[start + 1] {
                    last = i - 1;
                    break;
                }
            }
            let Some(arc) = longest(&work, start, last, limit) else {
                start += 1;
                continue;
            };
            if arc.count(0.001) > 4096 {
                return Err(OUTSIDE.into());
            }
            let points: Vec<_> = arc
                .samples(self.origin, 0.001)
                .into_iter()
                .map(xy)
                .collect();
            self.certify(&points, 0.00101, false)?;
            out.push(arc.json(offset));
            start = arc.end;
        }
        Ok(())
    }
}
