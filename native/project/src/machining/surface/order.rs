//! parallel-order.js. Preserve row direction, stable ties and whole-route fallback.
use super::*;

struct Node {
    min: Point,
    max: Point,
    left: Option<usize>,
    right: Option<usize>,
    parent: Option<usize>,
    first: usize,
    used: bool,
}

fn build(
    nodes: &mut [Node],
    paths: &Paths,
    ids: &mut [usize],
    parent: Option<usize>,
) -> Option<usize> {
    if ids.is_empty() {
        return None;
    }
    let mut min = [f64::INFINITY; 3];
    let mut max = [f64::NEG_INFINITY; 3];
    for &id in ids.iter() {
        for (k, v) in paths[id][0].into_iter().enumerate() {
            min[k] = min[k].min(v);
            max[k] = max[k].max(v);
        }
    }
    let mut axis = 0;
    for k in 1..3 {
        if max[k] - min[k] > max[axis] - min[axis] {
            axis = k;
        }
    }
    ids.sort_by(|&a, &b| {
        paths[a][0][axis]
            .partial_cmp(&paths[b][0][axis])
            .unwrap_or(std::cmp::Ordering::Equal)
            .then(a.cmp(&b))
    });
    let mid = ids.len() / 2;
    let id = ids[mid];
    let left = build(nodes, paths, &mut ids[..mid], Some(id));
    let right = build(nodes, paths, &mut ids[mid + 1..], Some(id));
    let first = *ids.iter().min()?;
    nodes[id] = Node {
        min,
        max,
        left,
        right,
        parent,
        first,
        used: false,
    };
    Some(id)
}

fn travel(paths: &Paths, order: &[usize]) -> f64 {
    order
        .windows(2)
        .map(|pair| {
            let a = paths[pair[0]].last().unwrap();
            let b = paths[pair[1]][0];
            length([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
        })
        .sum()
}

fn nearest(nodes: &[Node], paths: &Paths, id: usize, p: Point, best: &mut (f64, usize)) {
    let node = &nodes[id];
    if node.first == usize::MAX {
        return;
    }
    let gap = (0..3)
        .map(|k| (node.min[k] - p[k]).max(p[k] - node.max[k]).max(0.).powi(2))
        .sum::<f64>();
    if (gap, node.first) >= *best {
        return;
    }
    if !node.used {
        let d = (0..3)
            .map(|k| (p[k] - paths[id][0][k]).powi(2))
            .sum::<f64>();
        if (d, id) < *best {
            *best = (d, id);
        }
    }
    for child in [node.left, node.right].into_iter().flatten() {
        nearest(nodes, paths, child, p, best);
    }
}

pub(super) fn arrange(paths: &mut Paths, cancelled: &dyn Fn() -> bool) -> Checked<()> {
    if paths.len() < 2 {
        return Ok(());
    }
    let mut nodes: Vec<_> = (0..paths.len())
        .map(|_| Node {
            min: [0.; 3],
            max: [0.; 3],
            left: None,
            right: None,
            parent: None,
            first: usize::MAX,
            used: false,
        })
        .collect();
    let original: Vec<_> = (0..paths.len()).collect();
    let mut ids = original.clone();
    let root = build(&mut nodes, paths, &mut ids, None).ok_or(OUTSIDE)?;
    let mut order = vec![0];
    while order.len() < paths.len() {
        check(cancelled)?;
        let last = *order.last().unwrap();
        nodes[last].used = true;
        let mut cursor = Some(last);
        while let Some(i) = cursor {
            let node = &nodes[i];
            let first = if node.used { usize::MAX } else { i };
            cursor = node.parent;
            nodes[i].first = [node.left, node.right]
                .into_iter()
                .flatten()
                .fold(first, |acc, k| acc.min(nodes[k].first));
        }
        let mut best = (f64::INFINITY, usize::MAX);
        nearest(&nodes, paths, root, *paths[last].last().unwrap(), &mut best);
        if best.1 == usize::MAX {
            return Ok(());
        }
        order.push(best.1);
    }
    if travel(paths, &order) <= travel(paths, &original) + 1e-9 {
        *paths = order
            .into_iter()
            .map(|i| std::mem::take(&mut paths[i]))
            .collect();
    }
    Ok(())
}
