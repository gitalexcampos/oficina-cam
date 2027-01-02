//! candidateIndex and the global visit/facet limits in verifiedMeshBores.
use super::{triangle, Candidate, Value, RADIAL};

struct Bounds {
    low: [f64; 2],
    high: [f64; 2],
}

impl Bounds {
    fn empty() -> Self {
        Self {
            low: [f64::INFINITY; 2],
            high: [f64::NEG_INFINITY; 2],
        }
    }
    fn include(&mut self, p: [f64; 3], r: f64) {
        for (axis, v) in p.into_iter().enumerate().take(2) {
            self.low[axis] = self.low[axis].min(v - r);
            self.high[axis] = self.high[axis].max(v + r);
        }
    }
}

enum Entry {
    Leaf(usize),
    Children(Box<[Node; 2]>),
}

struct Node {
    bounds: Bounds,
    entry: Entry,
}

struct Budget {
    visits: usize,
    facets: usize,
}

impl Node {
    fn build(ids: &mut [usize], holes: &[Candidate]) -> Self {
        let mut bounds = Bounds::empty();
        for &id in ids.iter() {
            bounds.include(holes[id].center, holes[id].radius);
        }
        let entry = if ids.len() == 1 {
            Entry::Leaf(ids[0])
        } else {
            let span = |i: usize| bounds.high[i] - bounds.low[i];
            let axis = usize::from(span(0) <= span(1));
            ids.sort_by(|&a, &b| {
                holes[a].center[axis]
                    .partial_cmp(&holes[b].center[axis])
                    .unwrap_or(std::cmp::Ordering::Equal)
            });
            let (left, right) = ids.split_at_mut(ids.len() / 2);
            Entry::Children(Box::new([
                Self::build(left, holes),
                Self::build(right, holes),
            ]))
        };
        Self { bounds, entry }
    }

    fn visit(
        &self,
        i: usize,
        b: &Bounds,
        holes: &mut [Candidate],
        budget: &mut Budget,
    ) -> Option<()> {
        budget.visits = budget.visits.checked_sub(1)?;
        if (0..2).any(|a| b.low[a] > self.bounds.high[a] || b.high[a] < self.bounds.low[a]) {
            return Some(());
        }
        match &self.entry {
            Entry::Children(children) => {
                for child in children.iter() {
                    child.visit(i, b, holes, budget)?;
                }
            }
            Entry::Leaf(id) => {
                budget.facets = budget.facets.checked_sub(1)?;
                let faces = &mut holes[*id].faces;
                if faces.len() >= 10_000 {
                    return None;
                }
                faces.push(i);
            }
        }
        Some(())
    }
}

pub(super) fn assign(rows: &[Value], holes: &mut [Candidate]) -> Option<()> {
    let mut ids: Vec<_> = (0..holes.len()).collect();
    let tree = Node::build(&mut ids, holes);
    let mut budget = Budget {
        visits: 25_000_000,
        facets: 250_000,
    };
    for (i, row) in rows.iter().enumerate() {
        let mut bounds = Bounds::empty();
        for p in triangle(row)? {
            bounds.include(p, RADIAL);
        }
        tree.visit(i, &bounds, holes, &mut budget)?;
    }
    Some(())
}
