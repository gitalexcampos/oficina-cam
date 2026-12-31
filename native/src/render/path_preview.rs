//! src/ui/path-display.js and path-preview.js. Display clipping never changes
//! the motion stream. The caller supplies validated, rounded model coordinates.
pub type Point = [f64; 3];

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[repr(u8)]
pub enum Category {
    Travel = 0,
    Cut = 1,
    Entry = 2,
}
use Category::*;

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Motion {
    pub start: Point,
    pub end: Point,
    /// Rapid, ordinary feed, or plunge / certified ramp before clipping.
    pub category: Category,
}

#[derive(Clone, Copy, Debug)]
pub struct Envelope {
    pub low: Point,
    pub high: Point,
}

impl Envelope {
    pub fn parts(&self, m: Motion) -> impl Iterator<Item = Motion> {
        let a = m.start;
        let b = m.end;
        let travel = Some(Motion {
            category: Travel,
            ..m
        });
        let fragments = || {
            let delta: Point = std::array::from_fn(|i| b[i] - a[i]);
            if delta[0].hypot(delta[1]).hypot(delta[2]) < 1e-10 {
                return [None; 3];
            }
            if m.category == Travel {
                return [travel, None, None];
            }
            let (mut begin, mut end) = (0.0_f64, 1.0_f64);
            for i in 0..3 {
                if delta[i].abs() < 1e-14 {
                    if a[i] < self.low[i] - 1e-9 || a[i] > self.high[i] + 1e-9 {
                        return [travel, None, None];
                    }
                    continue;
                }
                let first = (self.low[i] - a[i]) / delta[i];
                let last = (self.high[i] - a[i]) / delta[i];
                begin = begin.max(first.min(last));
                end = end.min(first.max(last));
                if begin >= end - 1e-12 {
                    return [travel, None, None];
                }
            }
            let at = |t: f64| {
                if t <= 0. {
                    a
                } else if t >= 1. {
                    b
                } else {
                    std::array::from_fn(|i| a[i] + t * delta[i])
                }
            };
            let from = at(begin);
            let to = at(end);
            [
                (begin > 1e-12).then_some(Motion {
                    start: a,
                    end: from,
                    category: Travel,
                }),
                Some(Motion {
                    start: from,
                    end: to,
                    ..m
                }),
                (end < 1. - 1e-12).then_some(Motion {
                    start: to,
                    end: b,
                    category: Travel,
                }),
            ]
        };
        fragments().into_iter().flatten()
    }
}

#[derive(Debug)]
pub struct Preview {
    pub count: usize,
    pub motion_count: usize,
    /// Preserve the ordinal even when a single move splits into three.
    pub segments: Vec<(usize, Motion)>,
}

fn budgets(counts: [usize; 3], limit: usize) -> [usize; 3] {
    if counts.iter().sum::<usize>() <= limit {
        return counts;
    }
    let mut left = limit;
    let mut result = [0; 3];
    let mut take = |kind: Category, quota: usize| {
        let i = kind as usize;
        let extra = left.min(counts[i].min(quota).saturating_sub(result[i]));
        result[i] += extra;
        left -= extra;
    };
    for kind in [Entry, Travel, Cut] {
        take(kind, 1)
    }
    for kind in [Entry, Travel] {
        take(kind, limit / 4)
    }
    for kind in [Cut, Entry, Travel] {
        take(kind, limit)
    }
    result
}

pub fn sample(
    envelope: Envelope,
    motions: impl Iterator<Item = Motion> + Clone,
    limit: usize,
) -> Preview {
    let mut counts = [0usize; 3];
    let mut motion_count = 0;
    for m in motions.clone() {
        motion_count += 1;
        for part in envelope.parts(m) {
            counts[part.category as usize] += 1;
        }
    }
    let mut preview = Preview {
        count: counts.iter().sum(),
        motion_count,
        segments: Vec::new(),
    };
    let budget = budgets(counts, limit);
    let mut seen = [0usize; 3];
    let mut taken = [0usize; 3];
    for (ordinal, m) in motions.enumerate() {
        for part in envelope.parts(m) {
            let i = part.category as usize;
            let index = seen[i];
            seen[i] += 1;
            if taken[i] >= budget[i] {
                continue;
            }
            // JS Number arithmetic, including on wasm32 where usize is only 32 bits.
            let wanted = if budget[i] == 1 {
                0
            } else {
                (taken[i] as f64 * (counts[i] - 1) as f64 / (budget[i] - 1) as f64).floor() as usize
            };
            if index == wanted {
                preview.segments.push((ordinal, part));
                taken[i] += 1;
            }
        }
    }
    preview
}

/// src/ui/path-renderer.js:98–134. Layout is independent of the graphics API.
pub fn pack(preview: &Preview) -> Result<Vec<u8>, &'static str> {
    if !(1..=40000).contains(&preview.segments.len()) {
        return Err("sample-size");
    }
    let mut bytes = Vec::with_capacity(32 + 24 * preview.segments.len());
    for value in [0.0_f32, -1., 0., 1., 1., -1., 1., 1.] {
        bytes.extend(value.to_le_bytes());
    }
    for category in [Travel, Cut, Entry] {
        for (_, s) in &preview.segments {
            if s.category != category {
                continue;
            }
            for v in s.start.into_iter().chain(s.end) {
                let coordinate = v as f32;
                if !coordinate.is_finite() {
                    return Err("coordinate");
                }
                bytes.extend(coordinate.to_le_bytes());
            }
        }
    }
    Ok(bytes)
}
