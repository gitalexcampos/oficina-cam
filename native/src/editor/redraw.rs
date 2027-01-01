//! Scheduling from src/ui/camera-redraw.js. The host owns the frame clock,
//! layer cache and view. Apply every input to the view before requesting paint.

/// Use the editor's identity check, keeping frame tickets distinct from jobs.
#[derive(Clone, Debug)]
pub struct Ticket(super::commands::Ticket);

impl PartialEq for Ticket {
    fn eq(&self, other: &Self) -> bool {
        self.0.matches(&other.0)
    }
}

impl Eq for Ticket {}

#[derive(Default)]
pub struct CameraRedraw {
    pending: Option<Ticket>,
    dirty: bool,
}

impl CameraRedraw {
    /// On Some, schedule the ticket and paint immediately. Further requests
    /// share that frame and only the latest view needs to be drawn.
    pub fn request(&mut self) -> Option<Ticket> {
        if self.pending.is_some() {
            self.dirty = true;
            return None;
        }
        let ticket = Ticket(super::commands::Ticket::issue());
        self.pending = Some(ticket.clone());
        Some(ticket)
    }

    /// Paint if true. A cancelled callback cannot consume a new request.
    pub fn frame(&mut self, ticket: Ticket) -> bool {
        if self.pending.as_ref() != Some(&ticket) {
            return false;
        }
        self.pending = None;
        self.flush()
    }

    /// Paint if true before picking. Keep the frame for subsequent input.
    pub fn flush(&mut self) -> bool {
        std::mem::take(&mut self.dirty)
    }

    /// Another draw has already painted this view.
    pub fn presented(&mut self) {
        self.dirty = false;
    }

    /// Cancel the returned ticket at the host. Clear layers even on None.
    pub fn cancel(&mut self) -> Option<Ticket> {
        self.dirty = false;
        self.pending.take()
    }
}

#[derive(Debug, PartialEq)]
pub struct Progress<T> {
    pub label: T,
    pub peak: Option<f64>,
}

/// One visual consumer per editor. This does not own or cancel the worker.
pub struct ProgressRedraw<T> {
    redraw: CameraRedraw,
    latest: Option<T>,
    peak: Option<f64>,
    suspended: bool,
}

impl<T> Default for ProgressRedraw<T> {
    fn default() -> Self {
        Self {
            redraw: CameraRedraw::default(),
            latest: None,
            peak: None,
            suspended: false,
        }
    }
}

impl<T> ProgressRedraw<T> {
    /// Schedule the returned ticket and paint its label immediately.
    pub fn request(&mut self, label: T, fraction: Option<f64>) -> Option<(Ticket, Progress<T>)> {
        if let Some(value) = fraction.filter(|n| n.is_finite()) {
            self.peak = Some(self.peak.unwrap_or(0.).max(value));
        }
        self.latest = Some(label);
        self.schedule()
    }

    fn schedule(&mut self) -> Option<(Ticket, Progress<T>)> {
        if self.suspended || self.latest.is_none() {
            return None;
        }
        let ticket = self.redraw.request()?;
        Some((ticket, self.take()?))
    }

    fn take(&mut self) -> Option<Progress<T>> {
        Some(Progress {
            label: self.latest.take()?,
            peak: self.peak,
        })
    }

    pub fn frame(&mut self, ticket: Ticket) -> Option<Progress<T>> {
        if self.redraw.frame(ticket) {
            self.take()
        } else {
            None
        }
    }

    pub fn cancel(&mut self) -> Option<Ticket> {
        self.latest = None;
        self.peak = None;
        self.redraw.cancel()
    }

    /// Retain progress while hidden, cancelling only the frame callback.
    pub fn suspend(&mut self) -> Option<Ticket> {
        self.suspended = true;
        self.redraw.cancel()
    }

    pub fn resume(&mut self) -> Option<(Ticket, Progress<T>)> {
        self.suspended = false;
        self.schedule()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    // tests/auto/ui/camera-redraw.test.mjs
    #[test]
    fn first_and_last_pose_of_a_burst() {
        let mut redraw = CameraRedraw::default();
        let first = redraw.request().unwrap();
        let mut paints = vec![1];
        for _ in 2..=101 {
            assert!(redraw.request().is_none());
        }
        if redraw.frame(first) {
            paints.push(101);
        }
        let next = redraw.request().unwrap();
        paints.push(102);
        assert!(!redraw.frame(next));
        assert_eq!(paints, [1, 101, 102]);
    }

    #[test]
    fn external_paint_and_picking_consume_dirty_view_once() {
        let mut redraw = CameraRedraw::default();
        let first = redraw.request().unwrap();
        assert!(redraw.request().is_none());
        redraw.presented();
        assert!(!redraw.frame(first));
        let second = redraw.request().unwrap();
        assert!(redraw.request().is_none());
        assert!(redraw.flush());
        assert!(!redraw.flush());
        assert!(!redraw.frame(second));
        let third = redraw.request().unwrap();
        assert!(redraw.request().is_none());
        assert!(redraw.flush());
        assert!(redraw.request().is_none());
        assert!(redraw.frame(third));
    }

    #[test]
    fn restored_page_ignores_cancelled_and_foreign_callbacks() {
        let mut redraw = CameraRedraw::default();
        let stale = redraw.request().unwrap();
        assert!(redraw.request().is_none());
        assert_eq!(redraw.cancel(), Some(stale.clone()));
        assert!(!redraw.flush());
        let current = redraw.request().unwrap();
        assert!(redraw.request().is_none());
        assert!(!redraw.frame(stale));
        assert!(!redraw.frame(CameraRedraw::default().request().unwrap()));
        assert!(redraw.frame(current));
        assert!(redraw.cancel().is_none());
    }

    // Visual decisions from tests/auto/core/calculation-timeout.test.mjs
    #[test]
    fn latest_label_and_highest_fraction_survive_a_burst() {
        let mut redraw = ProgressRedraw::default();
        let (ticket, first) = redraw.request(1, Some(0.01)).unwrap();
        assert_eq!(first.label, 1);
        assert_eq!(first.peak, Some(0.01));
        for step in 2..=99 {
            assert!(redraw.request(step, Some(f64::from(step) / 100.)).is_none());
        }
        assert!(redraw.request(100, Some(0.2)).is_none());
        let last = redraw.frame(ticket).unwrap();
        assert_eq!(last.label, 100);
        assert_eq!(last.peak, Some(0.99));
    }

    #[test]
    fn terminal_result_discards_pending_paint_and_peak() {
        let mut redraw = ProgressRedraw::default();
        let (stale, _) = redraw.request(101, Some(1.01)).unwrap();
        assert!(redraw.request(102, None).is_none());
        assert_eq!(redraw.cancel(), Some(stale.clone()));
        let (current, fresh) = redraw.request(3, Some(0.03)).unwrap();
        assert_eq!(fresh.peak, Some(0.03));
        assert!(redraw.request(4, Some(0.04)).is_none());
        assert!(redraw.frame(stale).is_none());
        assert_eq!(redraw.cancel(), Some(current.clone()));
        assert!(redraw.frame(current).is_none());
    }

    #[test]
    fn suspension_keeps_pending_progress_until_resume_or_cancel() {
        let mut redraw = ProgressRedraw::default();
        let (first, _) = redraw.request("a", Some(0.7)).unwrap();
        assert!(redraw.request("b", None).is_none());
        assert_eq!(redraw.suspend(), Some(first.clone()));
        assert!(redraw.suspend().is_none());
        assert!(redraw.request("c", Some(0.8)).is_none());
        assert!(redraw.request("d", Some(f64::NAN)).is_none());
        assert!(redraw.frame(first).is_none());
        let (current, paint) = redraw.resume().unwrap();
        assert_eq!(paint.label, "d");
        assert_eq!(paint.peak, Some(0.8));
        assert!(redraw.resume().is_none());
        assert!(redraw.frame(current).is_none());
        assert!(redraw.suspend().is_none());
        assert!(redraw.request("e", None).is_none());
        assert!(redraw.cancel().is_none());
        assert!(redraw.resume().is_none());
        let (_, fresh) = redraw.request("f", Some(f64::INFINITY)).unwrap();
        assert_eq!(fresh.peak, None);
    }

    #[test]
    fn fractions_start_at_zero_and_keep_unbounded_finite_values() {
        let mut redraw = ProgressRedraw::default();
        let (ticket, paint) = redraw.request("start", Some(-1.)).unwrap();
        assert_eq!(paint.peak, Some(0.));
        assert!(redraw.request("end", Some(1.01)).is_none());
        assert!(redraw.request("done", None).is_none());
        let done = redraw.frame(ticket).unwrap();
        assert_eq!(done.label, "done");
        assert_eq!(done.peak, Some(1.01));
    }
}
