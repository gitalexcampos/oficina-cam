//! Position and inputs of the floating simulation timeline.
//! Port of src/simulation/simulation-timeline.js. The host handles focus,
//! event propagation, pointer capture, storage I/O and observer lifetimes.

pub const STORAGE_KEY: &str = "oficina-cam-simulation-timeline-v1";
pub const VERSION: u32 = 1;
const ANCHOR: [f64; 2] = [0.5, 1.];

/// Best-effort host action. Failure to persist does not undo a move.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Save {
    /// Write {version: VERSION, x, y} with normalized coordinates.
    Store([f64; 2]),
    Clear,
}

#[derive(Clone, Copy, Debug, PartialEq)]
struct Layout {
    viewport: [f64; 2],
    panel: [f64; 2],
}

impl Layout {
    fn bounds(self, axis: usize) -> [f64; 2] {
        let free = (self.viewport[axis] - self.panel[axis]).max(0.);
        let min = (free / 2.).min(12.);
        [min, (free - min).max(min)]
    }

    fn place(self, normalized: [f64; 2]) -> [f64; 2] {
        std::array::from_fn(|i| {
            let [min, max] = self.bounds(i);
            (min + (max - min) * normalized[i]).clamp(min, max)
        })
    }
}

#[derive(Clone, Copy, Debug)]
struct Drag {
    id: u64,
    start: [f64; 2],
    panel: [f64; 2],
}

/// Initially visible at the lower center. Position is local to the viewport
/// in CSS pixels. Nothing in this type owns a camera or a simulation cursor.
#[derive(Debug, Default)]
pub struct TimelinePosition {
    layout: Option<Layout>,
    normalized: Option<[f64; 2]>,
    // Keep the exact clamped pixels until the next placement, just as CSS
    // does. A normalization round trip can change the last bit of a drag.
    applied: Option<[f64; 2]>,
    drag: Option<Drag>,
    pending: Option<Save>,
    hidden: bool,
    disposed: bool,
}

impl TimelinePosition {
    /// Call only with decoded numeric fields. Use Default for unavailable,
    /// malformed or mistyped records, without rewriting the stored value.
    pub fn restored(version: u32, xy: [f64; 2]) -> Self {
        let valid = version == VERSION && xy.iter().all(|v| (0.0..=1.0).contains(v));
        Self {
            normalized: valid.then_some(xy),
            ..Self::default()
        }
    }

    /// Supply clientWidth/clientHeight and the measured panel size. Either
    /// element resizing ends a drag. Repainting an unchanged frame does not.
    pub fn layout(&mut self, viewport: [f64; 2], panel: [f64; 2]) -> Option<[f64; 2]> {
        let valid = viewport
            .into_iter()
            .chain(panel)
            .all(|v| v.is_finite() && v > 0.);
        let next = valid.then_some(Layout { viewport, panel });
        if !self.disposed && self.layout != next {
            self.stop_drag();
            self.layout = next;
            self.applied = None;
        }
        self.position()
    }

    pub fn position(&self) -> Option<[f64; 2]> {
        if self.hidden {
            return None;
        }
        let layout = self.layout?;
        Some(
            self.applied
                .unwrap_or_else(|| layout.place(self.normalized.unwrap_or(ANCHOR))),
        )
    }

    fn move_to(&mut self, mut point: [f64; 2]) {
        let Some(layout) = self.layout else {
            return;
        };
        let mut xy = self.normalized.unwrap_or(ANCHOR);
        for i in 0..2 {
            let [min, max] = layout.bounds(i);
            point[i] = point[i].clamp(min, max);
            if max > min {
                xy[i] = (point[i] - min) / (max - min);
            }
        }
        self.normalized = Some(xy);
        self.applied = Some(point);
    }

    pub fn dragging(&self) -> bool {
        self.drag.is_some()
    }

    /// Only the dedicated handle receives this event. True asks the host
    /// to consume it, focus the handle and request capture for this pointer.
    pub fn pointer_down(&mut self, id: u64, at: [f64; 2], button: i16, primary: bool) -> bool {
        if self.disposed
            || self.dragging()
            || button != 0
            || !primary
            || !at.into_iter().all(f64::is_finite)
        {
            return false;
        }
        self.applied = None;
        let Some(panel) = self.position() else {
            return false;
        };
        self.drag = Some(Drag {
            id,
            start: at,
            panel,
        });
        true
    }

    /// Coordinates must use the same client space as pointer_down, even
    /// outside the viewport or when the host cannot capture the pointer.
    pub fn pointer_move(&mut self, id: u64, at: [f64; 2]) -> bool {
        let Some(drag) = self.drag else {
            return false;
        };
        if drag.id != id || !at.into_iter().all(f64::is_finite) {
            return false;
        }
        self.move_to(std::array::from_fn(|i| {
            drag.panel[i] + at[i] - drag.start[i]
        }));
        true
    }

    /// Release, pointer cancellation and lost capture all keep the last move.
    pub fn pointer_end(&mut self, id: u64) -> bool {
        if self.drag.is_some_and(|drag| drag.id == id) {
            self.stop_drag();
            return true;
        }
        false
    }

    fn stop_drag(&mut self) {
        if self.drag.take().is_some() {
            self.pending = Some(self.normalized.map_or(Save::Clear, Save::Store));
        }
    }

    /// Handle-focused keydown only. modified indicates Alt, Ctrl or Meta.
    /// Return true only for commands whose default behavior must be consumed.
    pub fn key(&mut self, key: &str, shift: bool, modified: bool) -> bool {
        if self.disposed || self.hidden || modified {
            return false;
        }
        let step = if shift { 40. } else { 10. };
        let [dx, dy] = match key {
            "ArrowLeft" => [-step, 0.],
            "ArrowRight" => [step, 0.],
            "ArrowUp" => [0., -step],
            "ArrowDown" => [0., step],
            "Home" => {
                self.reset();
                return true;
            }
            _ => return false,
        };
        self.stop_drag();
        self.applied = None;
        if let Some([x, y]) = self.position() {
            self.move_to([x + dx, y + dy]);
            self.pending = self.normalized.map(Save::Store);
        }
        true
    }

    /// Reposition the timeline, without restarting simulation.
    pub fn reset(&mut self) {
        if !self.disposed {
            self.drag = None;
            self.normalized = None;
            self.applied = None;
            self.pending = Some(Save::Clear);
        }
    }

    pub fn set_visible(&mut self, visible: bool) {
        if !self.disposed {
            self.hidden = !visible;
            if self.hidden {
                self.stop_drag();
            } else {
                self.applied = None;
            }
        }
    }

    pub fn dispose(&mut self) {
        self.stop_drag();
        self.disposed = true;
    }

    /// Drain after input or resize. Multiple changes before the host writes
    /// the same storage key leave only the final value to persist.
    pub fn take_save(&mut self) -> Option<Save> {
        self.pending.take()
    }
}
