//! ASCII DXF model-space records. Extended entities follow the native ones
//! so they cannot change the working plane of the native drawing.
use super::{
    curves::{Ellipse, Frame},
    *,
};
use std::collections::HashMap;

type Group<'a> = (u16, &'a str);
#[derive(Clone, Copy)]
struct Record<'a> {
    kind: &'a str,
    fields: &'a [Group<'a>],
    nested: &'a [Group<'a>],
}
fn number(s: &str) -> Result<f64> {
    s.parse::<f64>().ok().filter(|v| v.is_finite()).ok_or(BAD)
}
impl<'a> Record<'a> {
    fn field(self, code: u16) -> Option<&'a str> {
        self.fields
            .iter()
            .find(|(key, _)| *key == code)
            .map(|(_, s)| *s)
    }
    fn num(self, code: u16, default: f64) -> Result<f64> {
        self.field(code).map(number).unwrap_or(Ok(default))
    }
    fn required(self, code: u16) -> Result<f64> {
        number(self.field(code).ok_or(BAD)?)
    }
    fn xy(self, x: u16) -> Result<Point> {
        Ok([self.required(x)?, self.required(x + 10)?])
    }
    fn all(self, code: u16) -> Result<Vec<f64>> {
        self.fields
            .iter()
            .filter(|(key, _)| *key == code)
            .map(|(_, s)| number(s))
            .collect()
    }
    fn extended(self) -> bool {
        matches!(self.kind, "ELLIPSE" | "SPLINE" | "INSERT")
    }
}

fn entity<'a>(groups: &'a [Group<'a>], i: &mut usize) -> Result<Record<'a>> {
    let &(0, kind) = groups.get(*i).ok_or(BAD)? else {
        return Err(BAD);
    };
    *i += 1;
    let start = *i;
    while *i < groups.len() && groups[*i].0 != 0 {
        *i += 1
    }
    Ok(Record {
        kind,
        fields: &groups[start..*i],
        nested: &[],
    })
}
fn record<'a>(groups: &'a [Group<'a>], i: &mut usize) -> Result<Record<'a>> {
    let mut item = entity(groups, i)?;
    let label = match item.kind {
        "POLYLINE" => "VERTEX",
        "INSERT" if item.num(66, 0.)? != 0. => "ATTRIB",
        _ => return Ok(item),
    };
    let start = *i;
    while groups.get(*i) == Some(&(0, label)) {
        entity(groups, i)?;
    }
    item.nested = &groups[start..*i];
    if groups.get(*i) == Some(&(0, "SEQEND")) {
        entity(groups, i)?;
    } else if item.kind == "POLYLINE" {
        return Err(BAD);
    }
    Ok(item)
}
fn groups(text: &str) -> Result<Vec<Group<'_>>> {
    if text.contains('\0') {
        return Err(BAD);
    }
    let text = text.trim_start_matches('\u{feff}').trim_end();
    let mut lines = text.split('\n');
    let mut result = Vec::new();
    while let Some(key) = lines.next() {
        let key = key.trim();
        if key.len() > 4 || key.is_empty() || !key.bytes().all(|c| c.is_ascii_digit()) {
            return Err(BAD);
        }
        let code = key.parse::<u16>().map_err(|_| BAD)?;
        let s = lines.next().ok_or(BAD)?.trim();
        if code != 999 {
            result.push((code, s))
        }
    }
    if result.last() != Some(&(0, "EOF")) {
        return Err(BAD);
    }
    Ok(result)
}

struct Block<'a> {
    base: [f64; 3],
    records: Vec<Record<'a>>,
}
#[derive(Default)]
struct Drawing {
    plane: Option<f64>,
    edges: Vec<Edge>,
    points: Vec<(Point, f64)>,
    skipped: serde_json::Map<String, Value>,
    references: usize,
    tol: f64,
}
impl Drawing {
    fn skip(&mut self, label: &str) {
        let valid = !label.is_empty()
            && label.len() <= 40
            && label.as_bytes()[0].is_ascii_uppercase()
            && label
                .bytes()
                .all(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || c == b'_')
            && !matches!(label, "PROTOTYPE" | "CONSTRUCTOR");
        let field = self
            .skipped
            .entry(if valid { label } else { "OTHER" })
            .or_insert(json!(0));
        *field = json!(field.as_u64().unwrap_or(0) + 1);
    }
    fn add(&mut self, e: Edge, z: f64) -> Result<()> {
        if self.plane.is_some_and(|v| v != z) {
            return Err(MultiplePlanes);
        }
        self.plane = Some(z);
        if self.edges.len() >= LIMIT {
            return Err(SegmentLimit);
        }
        if e.a.iter().chain(&e.b).any(|x| !x.is_finite()) || (!e.full() && distance(e.a, e.b) == 0.)
        {
            return Err(BAD);
        }
        if let Some(a) = e.arc {
            if !a.r.is_finite()
                || a.r <= 0.
                || !a.t.is_finite()
                || a.c.iter().any(|x| !x.is_finite())
                || !(a.s.abs() > 0. && a.s.abs() <= TAU)
            {
                return Err(BAD);
            }
        }
        self.edges.push(e);
        Ok(())
    }
    fn chain(&mut self, mut points: Vec<Point>, z: f64, mut ring: Option<usize>) -> Result<()> {
        if ring.is_none()
            && points.len() > 3
            && distance(points[0], points[points.len() - 1]) <= EPS
        {
            let last = points.len() - 1;
            points[last] = points[0];
            ring = Some(self.edges.len());
        }
        for pair in points.windows(2) {
            if distance(pair[0], pair[1]) != 0. {
                self.add(
                    Edge {
                        approx: true,
                        ring,
                        ..Edge::endpoints(pair[0], pair[1])
                    },
                    z,
                )?;
            }
        }
        Ok(())
    }
    fn ellipse(&mut self, data: Ellipse, z: f64, ring: Option<usize>) -> Result<()> {
        if let Some(a) = data.arc() {
            return self.add(Edge::from_arc(a), z);
        }
        self.chain(data.samples(self.tol)?, z, ring)
    }
    fn place(&mut self, e: Edge, z: f64, frame: Option<Frame>) -> Result<()> {
        let Some(f) = frame else {
            return self.add(e, z);
        };
        let depth = f.z + z * f.sz;
        match f.transform(e) {
            Ok(edge) => self.add(edge, depth),
            Err(ellipse) => self.ellipse(ellipse, depth, e.ring),
        }
    }
    fn insert(
        &mut self,
        item: Record,
        frame: Option<Frame>,
        blocks: &HashMap<String, Block>,
        depth: usize,
    ) -> Result<()> {
        for g in item.nested.iter().filter(|g| g.0 == 0) {
            self.skip(g.1)
        }
        let block = item
            .field(2)
            .and_then(|name| blocks.get(&name.to_uppercase()));
        let [sx, sy, sz] = [item.num(41, 1.)?, item.num(42, 1.)?, item.num(43, 1.)?];
        if block.is_none()
            || depth >= 16
            || item.num(67, 0.)? != 0.
            || item.num(210, 0.)? != 0.
            || item.num(220, 0.)? != 0.
            || item.num(230, 1.)? != 1.
            || sx == 0.
            || sy == 0.
            || sz == 0.
        {
            self.skip(item.kind);
            return Ok(());
        }
        let block = block.ok_or(BAD)?;
        let cols = item.num(70, 1.)?.max(1.);
        let rows = item.num(71, 1.)?.max(1.);
        if cols.fract() != 0. || rows.fract() != 0. {
            return Err(BAD);
        }
        let [x, y] = item.xy(10)?;
        let angle = item.num(50, 0.)? * PI / 180.;
        let (s, c) = trig(angle);
        let [a, b, d, e] = [c * sx, s * sx, -s * sy, c * sy];
        let [u, v, w] = block.base;
        let z = item.num(30, 0.)? - w * sz;
        let dx = item.num(44, 0.)?;
        let dy = item.num(45, 0.)?;
        for row in 0..rows as usize {
            for col in 0..cols as usize {
                self.references += 1;
                if self.references > 20000 {
                    return Err(SegmentLimit);
                }
                let (rx, ry) = (col as f64 * dx, row as f64 * dy);
                let m = [
                    a,
                    b,
                    d,
                    e,
                    x + c * rx - s * ry - a * u - d * v,
                    y + s * rx + c * ry - b * u - e * v,
                ];
                let own = Frame { m, z, sz };
                let inner = frame.map_or(own, |f| f.compose(own));
                for &child in &block.records {
                    self.draw(child, Some(inner), blocks, depth + 1)?;
                }
            }
        }
        Ok(())
    }
    fn draw(
        &mut self,
        item: Record,
        frame: Option<Frame>,
        blocks: &HashMap<String, Block>,
        depth: usize,
    ) -> Result<()> {
        let flags = item.num(70, 0.)? as i64;
        if item.kind == "INSERT" {
            return self.insert(item, frame, blocks, depth);
        }
        let normal = item.num(230, 1.)?;
        let curve = matches!(item.kind, "SPLINE" | "ELLIPSE" | "POINT");
        if item.num(67, 0.)? != 0.
            || item.num(210, 0.)? != 0.
            || item.num(220, 0.)? != 0.
            || normal.abs() != 1.
            || !curve && normal != 1.
            || item.num(39, 0.)? != 0.
            || item.kind == "POLYLINE" && flags & 126 != 0
        {
            self.skip(item.kind);
            return Ok(());
        }
        let apply = |p| frame.map_or(p, |f| f.apply(p));
        let world_z = |z| frame.map_or(z, |f| f.z + z * f.sz);
        match item.kind {
            "LINE" => {
                let z = item.num(30, 0.)?;
                if z != item.num(31, 0.)? {
                    self.skip(item.kind);
                    return Ok(());
                }
                self.place(Edge::endpoints(item.xy(10)?, item.xy(11)?), z, frame)
            }
            "POINT" => {
                if self.points.len() >= LIMIT {
                    return Err(SegmentLimit);
                }
                self.points
                    .push((apply(item.xy(10)?), world_z(item.num(30, 0.)?)));
                Ok(())
            }
            "CIRCLE" | "ARC" => {
                let full = item.kind == "CIRCLE";
                let t = if full {
                    0.
                } else {
                    item.required(50)? * PI / 180.
                };
                let s = if full {
                    TAU
                } else {
                    turn(item.required(51)? * PI / 180. - t)
                };
                let arc = Arc {
                    c: item.xy(10)?,
                    r: item.required(40)?,
                    t,
                    s,
                    full,
                };
                self.place(Edge::from_arc(arc), item.num(30, 0.)?, frame)
            }
            "ELLIPSE" => {
                let major = item.xy(11)?;
                let ratio = item.required(40)?;
                let t = item.num(41, 0.)?;
                let end = item.num(42, TAU)?;
                let s = if (end - t).abs() >= TAU - 1e-9 {
                    TAU
                } else {
                    turn(end - t)
                };
                if item.num(31, 0.)? != 0.
                    || ratio <= 0.
                    || distance(major, [0.; 2]) == 0.
                    || s <= 0.
                {
                    self.skip(item.kind);
                    return Ok(());
                }
                let linear = |p| frame.map_or(p, |f| f.linear(p));
                let u = linear(major);
                let v = linear([-major[1] * ratio * normal, major[0] * ratio * normal]);
                self.ellipse(
                    Ellipse {
                        c: apply(item.xy(10)?),
                        u,
                        v,
                        t,
                        s,
                    },
                    world_z(item.num(30, 0.)?),
                    None,
                )
            }
            "POLYLINE" | "LWPOLYLINE" | "SPLINE" => {
                let mut nodes = vertices(item)?;
                if nodes.iter().any(|v| v.z != nodes[0].z) {
                    self.skip(item.kind);
                    return Ok(());
                }
                if item.kind == "SPLINE" {
                    let ps = nodes.iter().map(|v| apply(v.xy)).collect::<Vec<_>>();
                    let points = curves::spline(
                        &ps,
                        item.required(71)?,
                        item.all(40)?,
                        &item.all(41)?,
                        self.tol,
                    )?;
                    if points.len() < 2 || points.iter().all(|&p| distance(p, points[0]) == 0.) {
                        return Err(BAD);
                    }
                    return self.chain(points, world_z(nodes[0].z), None);
                }
                let closed = flags & 1 != 0;
                if closed && nodes[0].xy == nodes[nodes.len() - 1].xy {
                    nodes.pop();
                }
                let ring = closed.then_some(self.edges.len());
                let z = item.num(if item.kind == "LWPOLYLINE" { 38 } else { 30 }, 0.)? + nodes[0].z;
                for i in 0..nodes.len() - usize::from(!closed) {
                    let a = nodes[i];
                    let b = nodes[(i + 1) % nodes.len()];
                    let edge = bulge(a.xy, b.xy, a.bulge)?;
                    self.place(Edge { ring, ..edge }, z, frame)?;
                }
                Ok(())
            }
            _ => {
                self.skip(item.kind);
                Ok(())
            }
        }
    }
}

#[derive(Clone, Copy)]
struct Vertex {
    xy: Point,
    z: f64,
    bulge: f64,
}
fn vertices(item: Record) -> Result<Vec<Vertex>> {
    let mut out = Vec::new();
    if item.kind == "POLYLINE" {
        let mut i = 0;
        while i < item.nested.len() {
            let p = entity(item.nested, &mut i)?;
            out.push(Vertex {
                xy: p.xy(10)?,
                z: p.num(30, 0.)?,
                bulge: p.num(42, 0.)?,
            });
        }
    } else {
        for &(k, s) in item.fields {
            if k == 10 {
                out.push(Vertex {
                    xy: [number(s)?, f64::NAN],
                    z: 0.,
                    bulge: 0.,
                });
            } else if let Some(p) = out.last_mut() {
                match k {
                    20 => p.xy[1] = number(s)?,
                    30 => p.z = number(s)?,
                    42 if item.kind != "SPLINE" => p.bulge = number(s)?,
                    _ => {}
                }
            }
        }
        if item.kind == "LWPOLYLINE" && item.required(90)? != out.len() as f64 {
            return Err(BAD);
        }
    }
    if out.len() < 2 || out.iter().any(|v| !v.xy[1].is_finite()) {
        return Err(BAD);
    }
    Ok(out)
}
fn bulge(a: Point, b: Point, value: f64) -> Result<Edge> {
    let chord = distance(a, b);
    if chord == 0. {
        return Err(BAD);
    }
    let mut edge = Edge::endpoints(a, b);
    if value != 0. {
        let d = chord * (1. / value - value) / 4.;
        let c = [
            (a[0] + b[0]) / 2. - (b[1] - a[1]) * d / chord,
            (a[1] + b[1]) / 2. + (b[0] - a[0]) * d / chord,
        ];
        edge.arc = Some(Arc {
            c,
            r: distance(a, c),
            t: (a[1] - c[1]).atan2(a[0] - c[0]),
            s: 4. * value.atan(),
            full: false,
        });
    }
    Ok(edge)
}

fn block<'a>(header: Record, body: &'a [Group<'a>]) -> Result<Block<'a>> {
    let base = [
        header.num(10, 0.)?,
        header.num(20, 0.)?,
        header.num(30, 0.)?,
    ];
    let mut records = Vec::new();
    let mut i = 0;
    while i < body.len() {
        records.push(record(body, &mut i)?)
    }
    Ok(Block { base, records })
}

pub(crate) fn read(
    name: &str,
    bytes: &[u8],
    chosen: &str,
    thickness: f64,
) -> Result<(Value, Value)> {
    let text = String::from_utf8_lossy(bytes)
        .replace("\r\n", "\n")
        .replace('\r', "\n");
    let groups = groups(&text)?;
    let mut i = 0;
    let mut section = "";
    let mut entities = false;
    let mut blocks = HashMap::new();
    let mut definition = None;
    let mut unit = "";
    let mut items = Vec::new();
    while i < groups.len() {
        match groups[i] {
            (0, "SECTION") => {
                let Some(&(2, label)) = groups.get(i + 1) else {
                    return Err(BAD);
                };
                if !section.is_empty() {
                    return Err(BAD);
                }
                section = label;
                entities |= label == "ENTITIES";
                i += 2;
            }
            (0, "ENDSEC") => {
                section = "";
                definition = None;
                i += 1
            }
            (9, "$INSUNITS") if section == "HEADER" => {
                if let Some((70, id)) = groups.get(i + 1) {
                    unit = id
                        .parse::<usize>()
                        .ok()
                        .and_then(|idx| UNITS.get(idx))
                        .map_or("", |p| p.0)
                }
                i += 1;
            }
            (0, kind) if section == "BLOCKS" => {
                let end = i;
                let header = entity(&groups, &mut i)?;
                if kind == "BLOCK" {
                    definition = Some((header, i))
                } else if kind == "ENDBLK" {
                    if let Some((header, start)) = definition.take() {
                        if let (Some(key), Ok(value)) =
                            (header.field(2), block(header, &groups[start..end]))
                        {
                            blocks.insert(key.to_uppercase(), value);
                        }
                    }
                }
            }
            (0, _) if section == "ENTITIES" => items.push(record(&groups, &mut i)?),
            _ => i += 1,
        }
    }
    if !section.is_empty() || !entities {
        return Err(BAD);
    }
    if unit.is_empty() {
        unit = chosen
    } else if !chosen.is_empty() && unit != chosen {
        return Err(Unit);
    }
    let scale = factor(unit)?;
    let mut state = Drawing {
        tol: ARC_TOL / scale,
        ..Drawing::default()
    };
    for &item in items.iter().filter(|x| !x.extended()) {
        state.draw(item, None, &blocks, 0)?;
    }
    for item in items.into_iter().filter(|x| x.extended()) {
        let before = (
            state.edges.len(),
            state.points.len(),
            state.plane,
            state.skipped.clone(),
        );
        match state.draw(item, None, &blocks, 0) {
            Ok(()) => {}
            Err(SegmentLimit) => return Err(SegmentLimit),
            Err(_) => {
                state.edges.truncate(before.0);
                state.points.truncate(before.1);
                state.plane = before.2;
                state.skipped = before.3;
                state.skip(item.kind);
            }
        }
    }
    if state.edges.is_empty() {
        return Err(Empty);
    }
    let (min, _) = bounds(&state.edges);
    let place = |p: Point| [(p[0] - min[0]) * scale, (p[1] - min[1]) * scale];
    let mut drawing =
        json!({"name":name,"unit":unit,"thickness":thickness,"originMM":min.map(|v|v*scale)});
    drawing["segments"] = Value::Array(state.edges.iter().map(|e| e.json(place, scale)).collect());
    let mut sketch = Vec::new();
    for (xy, z) in std::mem::take(&mut state.points) {
        if state.plane == Some(z) && xy.iter().all(|x| x.is_finite()) {
            sketch.push(place(xy))
        } else {
            state.skip("POINT")
        }
    }
    if !sketch.is_empty() {
        drawing["sketchPoints"] = json!(sketch)
    }
    drawing_paths(&drawing)?;
    Ok((drawing, Value::Object(state.skipped)))
}
