use super::*;
use std::collections::{BTreeMap, HashMap, HashSet};

#[derive(Debug)]
pub struct Circle {
    pub center: Point,
    pub radius: f64,
}
#[derive(Debug)]
pub struct Path {
    pub id: usize,
    pub kind: &'static str,
    pub segment_ids: Vec<usize>,
    pub chains: Vec<Vec<Point>>,
    pub circle: Option<Circle>,
}

impl Edge {
    fn steps(&self) -> usize {
        let Some(arc) = self.arc else { return 1 };
        let angle = (4. * (ARC_TOL / (2. * arc.r)).min(1.).sqrt().asin()).min(0.15);
        (arc.s.abs() / angle).ceil().max(1.) as usize
    }
    fn samples(&self) -> Result<Vec<Point>> {
        let n = self.steps();
        if n > 12000 {
            return Err(SegmentLimit);
        }
        let mut points = Vec::with_capacity(n + 1);
        points.push(self.a);
        if let Some(arc) = self.arc {
            for j in 1..n {
                points.push(on_circle(arc.c, arc.r, arc.t + arc.s * j as f64 / n as f64))
            }
        }
        points.push(self.b);
        Ok(points)
    }
}

/// Individual DXF edge, with the same subdivision as a complete drawing path.
pub(crate) fn drawing_segment(d: &Value, i: usize) -> Result<Vec<Point>> {
    decode(d)?.get(i).ok_or(Selection)?.samples()
}

fn connected(
    edges: &[Edge],
    id: usize,
    ids: Vec<usize>,
    ordered: &[(usize, bool)],
    closed: bool,
    vector: bool,
) -> Result<Path> {
    let mut points = Vec::new();
    let mut end = [0.; 2];
    let mut circle = edges[ordered[0].0].arc;
    let mut direction = 0.;
    let mut sweep = 0.;
    for &(idx, forward) in ordered {
        let e = edges[idx];
        let mut samples = e.samples()?;
        if !forward {
            samples.reverse()
        }
        end = samples.pop().ok_or(BAD)?;
        points.extend(samples);
        if let (Some(a), Some(b)) = (circle, e.arc) {
            let dir = if forward { b.s.signum() } else { -b.s.signum() };
            if direction == 0. {
                direction = dir
            }
            if direction != dir || distance(a.c, b.c) > EPS || (a.r - b.r).abs() > EPS {
                circle = None
            }
            sweep += b.s.abs();
        } else {
            circle = None
        }
    }
    if points.len() > 160_000 && !vector {
        return Err(SegmentLimit);
    }
    points.push(if closed { points[0] } else { end });
    let circle = circle
        .filter(|_| closed && (sweep - TAU).abs() <= EPS)
        .map(|a| Circle {
            center: a.c,
            radius: a.r,
        });
    Ok(Path {
        id,
        segment_ids: ids,
        kind: if closed { "closed" } else { "open" },
        chains: vec![points],
        circle,
    })
}

fn vector_paths(list: &Value, edges: &[Edge]) -> Result<Vec<Path>> {
    let mut cursor = 0usize;
    let mut paths = Vec::new();
    for p in list
        .as_array()
        .filter(|v| v.len() <= edges.len())
        .ok_or(BAD)?
    {
        let count = p["count"]
            .as_u64()
            .filter(|&x| x > 0 && x <= (edges.len() - cursor) as u64)
            .ok_or(BAD)? as usize;
        let closed = p["closed"].as_bool().ok_or(BAD)?;
        if p["first"].as_u64() != Some(cursor as u64)
            || !matches!(p["rule"].as_str(), Some("nonzero" | "evenodd" | "none"))
            || p["group"]
                .as_u64()
                .is_none_or(|x| x > 9_007_199_254_740_991)
            || p.get("approximated").is_some_and(|v| v != true)
        {
            return Err(BAD);
        }
        let end = cursor + count;
        if edges[cursor..end]
            .windows(2)
            .any(|p| distance(p[0].b, p[1].a) > EPS)
            || closed && distance(edges[cursor].a, edges[end - 1].b) > EPS
        {
            return Err(BAD);
        }
        let ids = (cursor..end).collect::<Vec<_>>();
        let ordered = (cursor..end).map(|i| (i, true)).collect::<Vec<_>>();
        paths.push(connected(edges, cursor, ids, &ordered, closed, true)?);
        cursor = end;
    }
    if cursor != edges.len() {
        return Err(BAD);
    }
    Ok(paths)
}

struct Node {
    p: Point,
    edges: Vec<usize>,
    ambiguous: bool,
}
#[derive(Default)]
struct Graph {
    nodes: Vec<Node>,
    buckets: HashMap<(i64, i64), Vec<usize>>,
}

impl Graph {
    fn endpoint(&mut self, p: Point) -> usize {
        let [x, y] = p.map(|n| (n / EPS).floor() as i64);
        let mut hits = Vec::new();
        for a in x - 1..=x + 1 {
            for b in y - 1..=y + 1 {
                if let Some(ids) = self.buckets.get(&(a, b)) {
                    hits.extend(
                        ids.iter()
                            .copied()
                            .filter(|&i| distance(self.nodes[i].p, p) <= EPS),
                    );
                }
            }
        }
        if hits.len() > 1 {
            for &id in &hits {
                self.nodes[id].ambiguous = true
            }
        }
        if let Some(&id) = hits.first() {
            return id;
        }
        let id = self.nodes.len();
        self.nodes.push(Node {
            p,
            edges: Vec::new(),
            ambiguous: false,
        });
        self.buckets.entry((x, y)).or_default().push(id);
        id
    }
}

fn separate(edges: &[Edge], ids: Vec<usize>, kind: &'static str) -> Result<Path> {
    let chains = ids
        .iter()
        .map(|&i| edges[i].samples())
        .collect::<Result<_>>()?;
    Ok(Path {
        id: ids[0],
        kind,
        segment_ids: ids,
        chains,
        circle: None,
    })
}

pub fn drawing_paths(drawing: &Value) -> Result<Vec<Path>> {
    let edges = decode(drawing)?;
    if edges.iter().map(|e| e.steps() + 1).sum::<usize>() > 500_000 {
        return Err(SegmentLimit);
    }
    if let Some(v) = drawing.get("vectorPaths") {
        return vector_paths(v, &edges);
    }
    let mut paths = Vec::new();
    let mut graph = Graph::default();
    let mut visited = vec![false; edges.len()];
    let mut links = vec![[0; 2]; edges.len()];
    let mut rings = BTreeMap::<usize, Vec<usize>>::new();
    for (i, e) in edges.iter().enumerate() {
        if e.full() {
            visited[i] = true;
            let arc = e.arc.ok_or(BAD)?;
            paths.push(Path {
                id: i,
                kind: "closed",
                segment_ids: vec![i],
                chains: vec![e.samples()?],
                circle: Some(Circle {
                    center: arc.c,
                    radius: arc.r,
                }),
            });
        } else if let Some(id) = e.ring {
            visited[i] = true;
            rings.entry(id).or_default().push(i);
        } else {
            links[i] = [graph.endpoint(e.a), graph.endpoint(e.b)];
            for j in links[i] {
                graph.nodes[j].edges.push(i)
            }
        }
    }
    for (id, ids) in rings {
        let closed = ids[0] == id
            && ids.len() >= 2
            && ids
                .iter()
                .enumerate()
                .all(|(j, &i)| distance(edges[i].b, edges[ids[(j + 1) % ids.len()]].a) <= EPS);
        if closed {
            let order = ids.iter().map(|&i| (i, true)).collect::<Vec<_>>();
            paths.push(connected(&edges, id, ids, &order, true, false)?)
        } else {
            paths.push(separate(&edges, ids, "open")?)
        }
    }
    let nodes = graph.nodes;
    for i in 0..edges.len() {
        if visited[i] {
            continue;
        }
        visited[i] = true;
        let mut component = vec![i];
        let mut covered = HashSet::new();
        let mut branch = false;
        let mut start = None;
        let mut j = 0;
        while j < component.len() {
            for n in links[component[j]] {
                if !covered.insert(n) {
                    continue;
                }
                let node = &nodes[n];
                branch |= node.ambiguous || node.edges.len() > 2;
                if start.is_none() && node.edges.len() == 1 {
                    start = Some(n)
                }
                for &e in &node.edges {
                    if !visited[e] {
                        visited[e] = true;
                        component.push(e);
                    }
                }
            }
            j += 1;
        }
        if branch {
            paths.push(separate(&edges, component, "branched")?);
            continue;
        }
        let mut n = start.unwrap_or(links[i][0]);
        let mut edge = if start.is_some() {
            nodes[n].edges[0]
        } else {
            i
        };
        let mut order = Vec::new();
        for j in 0..component.len() {
            let [a, b] = links[edge];
            order.push((edge, a == n));
            n = if a == n { b } else { a };
            if j + 1 < component.len() {
                edge = *nodes[n].edges.iter().find(|&&x| x != edge).ok_or(BAD)?
            }
        }
        let mut path = connected(&edges, i, component, &order, start.is_none(), false)?;
        if start.is_some() {
            *path.chains[0].last_mut().ok_or(BAD)? = nodes[n].p
        }
        paths.push(path);
    }
    paths.sort_by_key(|p| p.id);
    Ok(paths)
}

pub fn validate_drawing_selection(paths: &[Path], parameters: &Value) -> Result<()> {
    let find = |v: &Value| -> Result<&Path> {
        let id = v.as_u64().ok_or(Selection)?;
        paths.iter().find(|p| p.id as u64 == id).ok_or(Selection)
    };
    let op = parameters["operation"].as_str().ok_or(Selection)?;
    if matches!(op, "drill" | "bore" | "thread" | "screwSeat" | "tap") {
        for h in parameters["drillHoles"].as_array().ok_or(Selection)? {
            if h["kind"] == "manual" {
                continue;
            }
            let circle = find(&h["profileId"])?.circle.as_ref().ok_or(Selection)?;
            if h["kind"] != "dxf"
                || h["radius"].as_f64() != Some(circle.radius)
                || point(&h["xy"])? != circle.center
            {
                return Err(Selection);
            }
        }
        return Ok(());
    }
    if op == "profile2d" && parameters["areaMode"] == "model-lines" {
        return Ok(());
    }
    if !matches!(
        op,
        "profile2d" | "contours2d" | "adaptive2d" | "vcarve" | "trace" | "chamfer"
    ) || parameters["areaMode"] != "dxf-profile"
    {
        return Err(Selection);
    }
    if op == "vcarve" && parameters["tool"] != "vbit" {
        return Err(Selection);
    }
    let trace = matches!(op, "trace" | "chamfer");
    if let Some(ids) = parameters.get("dxfProfileIds") {
        let mut seen = HashSet::new();
        for id in ids
            .as_array()
            .filter(|ids| ids.len() <= LIMIT)
            .ok_or(Selection)?
        {
            if !seen.insert(id) {
                return Err(Selection);
            }
            if let Some(s) = id.as_str().filter(|_| trace) {
                let n = s
                    .strip_prefix('s')
                    .and_then(|n| n.parse::<usize>().ok())
                    .ok_or(Selection)?;
                if s != format!("s{n}")
                    || !paths
                        .iter()
                        .any(|p| p.segment_ids.len() > 1 && p.segment_ids.contains(&n))
                {
                    return Err(Selection);
                }
            } else {
                let path = find(id)?;
                if path.kind == "branched" || (!trace && path.kind != "closed") {
                    return Err(OpenContour);
                }
            }
        }
    }
    Ok(())
}
