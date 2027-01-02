//! Analytic horizontal STEP lines and circular arcs for a single positioned
//! instance. Re-read the source, never treat a saved pick as a curve.
use super::*;
use crate::imports::{decode_base64, identity::stripped};
use crate::machining::indexed::{angle::atan2, hypot};
use crate::machining::rotary::norm;
use std::f64::consts::TAU;
mod origin;

fn dot(a: Point, b: Point) -> f64 {
    (0..3).fold(0., |v, i| v + a[i] * b[i])
}
fn sub(a: Point, b: Point) -> Point {
    std::array::from_fn(|i| a[i] - b[i])
}
fn unit(p: Point) -> Option<Point> {
    let len = norm(p);
    (len > 0. && len.is_finite()).then(|| p.map(|v| v / len))
}

// setupRotationMatrix deliberately retains tiny sine and cosine terms.
// The placement code separately rounds near-orthogonal transforms.
fn matrix(angles: &Value) -> Option<Matrix> {
    let a: Point = if angles.is_null() {
        [0.; 3]
    } else {
        serde_json::from_value(angles.clone()).ok()?
    };
    let [(sx, cx), (sy, cy), (sz, cz)] = a.map(|v| trig(v * PI / 180.));
    Some([
        [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx],
        [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx],
        [-sy, cy * sx, cy * cx],
    ])
}

struct Transform {
    axes: Matrix,
    shift: Point,
}
impl Transform {
    fn apply(&self, p: Point) -> Point {
        std::array::from_fn(|i| (0..3).fold(self.shift[i], |v, k| v + self.axes[i][k] * p[k]))
    }
    fn from_mesh(model: &Value, item: &Value, placed: &[Value]) -> Option<Self> {
        let a = matrix(&model["orientation"])?;
        let b = matrix(&item["rotation"])?;
        let axes = b.map(|row| a.map(|other| dot(row, other)));
        let original = model["triangles"].as_array()?;
        if original.is_empty() || placed.len() != original.len() {
            return None;
        }
        let mut transform = Self {
            axes,
            shift: [0.; 3],
        };
        for (i, (left, right)) in original.iter().zip(placed).enumerate() {
            let left: [f64; 9] = serde_json::from_value(left.clone()).ok()?;
            let right: [f64; 9] = serde_json::from_value(right.clone()).ok()?;
            for j in [0, 3, 6] {
                let old = [left[j], left[j + 1], left[j + 2]];
                let current = [right[j], right[j + 1], right[j + 2]];
                if i == 0 && j == 0 {
                    transform.shift = sub(current, transform.apply(old));
                }
                if sub(transform.apply(old), current)
                    .iter()
                    .any(|x| !x.is_finite() || x.abs() > 1e-6)
                {
                    return None;
                }
            }
        }
        Some(transform)
    }
}
struct Axes {
    center: Point,
    normal: Point,
    u: Point,
    v: Point,
}
pub(super) struct Circle {
    pub center: Point,
    pub normal: Point,
    pub middle: Point,
    pub origin: Point,
    pub radius: f64,
    pub span: f64,
    sweep: f64,
}
pub(super) struct Segment<'a> {
    pub id: &'a str,
    pub start: &'a str,
    pub end: &'a str,
    pub a: Point,
    pub b: Point,
    pub points: Vec<Point>,
    pub circle: Option<Circle>,
}
pub(super) struct Reader<'a> {
    pub records: part21::Table<'a>,
    scale: f64,
    translation: Point,
    transform: Transform,
    pub size: Point,
}
impl<'a> Reader<'a> {
    // stepSelectionBody and stepVerticesMatch in src/importers/step-profiles.js.
    // This is a selection identity check, never a tolerance for cutting.
    pub(super) fn origin_body(&self, original: &Value) -> Option<()> {
        use std::collections::HashSet;
        let mut solid = None;
        let mut faces = HashSet::new();
        for (&id, item) in &self.records {
            match item.tag {
                "BREP_WITH_VOIDS" | "ITEM_DEFINED_TRANSFORMATION" | "MAPPED_ITEM" => return None,
                "MANIFOLD_SOLID_BREP" => {
                    if solid.replace(item).is_some() {
                        return None;
                    }
                }
                "ADVANCED_FACE" => {
                    faces.insert(id);
                }
                _ => {}
            }
        }
        let shell = self.records.get(solid?.args.get(1)?)?;
        if shell.tag != "CLOSED_SHELL" || faces.is_empty()
            || part21::refs(shell.args.get(1)?).collect::<HashSet<_>>() != faces
        {
            return None;
        }
        fn key(p: Point) -> Option<[u64; 3]> {
            let scaled = p.map(|v| v * 10000.);
            if !scaled.iter().all(|n| n.is_finite()) {
                return None;
            }
            Some(scaled.map(|v| {
                let lo = v.floor();
                let rounded = if v - lo >= 0.5 { lo + 1. } else { lo };
                if rounded == 0. { 0 } else { rounded.to_bits() }
            }))
        }
        let mut vertices = HashSet::new();
        for row in original["triangles"].as_array()? {
            let xyz = serde_json::from_value::<[f64; 9]>(row.clone()).ok()?;
            for j in [0, 3, 6] {
                vertices.insert(key([xyz[j], xyz[j + 1], xyz[j + 2]])?);
            }
        }
        let mut any = false;
        for (&id, item) in &self.records {
            if item.tag == "VERTEX_POINT" {
                let p = self.vertex(id)?;
                let translated = std::array::from_fn(|j| p[j] + self.translation[j]);
                if !vertices.contains(&key(translated)?) {
                    return None;
                }
                any = true;
            }
        }
        any.then_some(())
    }
    pub(super) fn horizontal(&self, id: &str) -> Option<(Point, bool)> {
        let Axes { center, normal, .. } = self.axes(id)?;
        let a = self.map(center);
        let b = self.map(std::array::from_fn(|i| center[i] + normal[i]));
        let d = sub(b, a);
        (hypot(d[0], d[1]) <= 1e-5).then_some((a, d[2] > 0.))
    }
    pub(super) fn radius(&self, value: &str) -> Option<f64> {
        let radius = value.parse::<f64>().ok()? * self.scale;
        (radius.is_finite() && radius > 0.).then_some(radius)
    }
    fn coords(&self, id: &str, kind: &str) -> Option<Point> {
        let item = self.records.get(id)?;
        if item.tag != kind {
            return None;
        }
        let params = item.args.get(1)?.strip_prefix('(')?.strip_suffix(')')?;
        let mut values = params.split(',');
        let mut coords = [0.; 3];
        for v in &mut coords {
            *v = values.next()?.trim().parse::<f64>().ok()?;
            if !v.is_finite() {
                return None;
            }
        }
        values.next().is_none().then_some(coords)
    }
    fn world(&self, id: &str) -> Option<Point> {
        Some(self.coords(id, "CARTESIAN_POINT")?.map(|v| v * self.scale))
    }
    fn vertex(&self, id: &str) -> Option<Point> {
        let r = self.records.get(id)?;
        if r.tag != "VERTEX_POINT" {
            return None;
        }
        self.world(r.args.get(1)?)
    }
    fn map(&self, p: Point) -> Point {
        self.transform
            .apply(std::array::from_fn(|i| p[i] + self.translation[i]))
    }
    fn axes(&self, id: &str) -> Option<Axes> {
        let r = self.records.get(id)?;
        if r.tag != "AXIS2_PLACEMENT_3D" {
            return None;
        }
        let center = self.world(r.args.get(1)?)?;
        let direction = |k: usize, default: Point| match r.args.get(k).copied() {
            None | Some("$" | "") => Some(default),
            Some(id) => unit(self.coords(id, "DIRECTION")?),
        };
        let normal = direction(2, [0., 0., 1.])?;
        let reference = direction(
            3,
            if normal[0].abs() > 0.9 {
                [0., 1., 0.]
            } else {
                [1., 0., 0.]
            },
        )?;
        let u = unit(sub(reference, normal.map(|v| v * dot(reference, normal))))?;
        let v = std::array::from_fn(|i| {
            let (j, k) = ((i + 1) % 3, (i + 2) % 3);
            normal[j] * u[k] - normal[k] * u[j]
        });
        Some(Axes {
            center,
            normal,
            u,
            v,
        })
    }
    fn placements(&self) -> Option<()> {
        for rec in self
            .records
            .values()
            .filter(|r| r.tag == "ITEM_DEFINED_TRANSFORMATION")
        {
            let a = self.axes(rec.args.get(2)?)?;
            let b = self.axes(rec.args.get(3)?)?;
            for (x, y) in [(a.center, b.center), (a.normal, b.normal), (a.u, b.u)] {
                if norm(sub(x, y)) > EPS {
                    return None;
                }
            }
        }
        Some(())
    }
    // detectLines retains actual endpoints within the tighter vertex budget.
    // An EDGE_LOOP may instead traverse a reversed or full circular arc.
    pub(super) fn segment(&self, id: &'a str, reverse: bool, lines: bool) -> Option<Segment<'a>> {
        let edge = self.records.get(id)?;
        if edge.tag != "EDGE_CURVE" {
            return None;
        }
        let first = *edge.args.get(1)?;
        let last = *edge.args.get(2)?;
        let (first, last) = if reverse {
            (last, first)
        } else {
            (first, last)
        };
        if lines && first == last {
            return None;
        }
        let (a, b) = (self.vertex(first)?, self.vertex(last)?);
        let mut curve = self.records.get(*edge.args.get(3)?)?;
        if matches!(curve.tag, "SURFACE_CURVE" | "SEAM_CURVE") {
            curve = self.records.get(*curve.args.get(1)?)?;
        }
        let mut segment = Segment {
            id,
            start: first,
            end: last,
            a,
            b,
            points: vec![],
            circle: None,
        };
        if curve.tag == "LINE" {
            segment.points = vec![self.map(a), self.map(b)];
            return Some(segment);
        }
        if curve.tag != "CIRCLE" {
            return None;
        }
        let sense = edge.args.get(4).copied();
        if lines && !matches!(sense, Some(".T." | ".F.")) {
            return None;
        }
        let sign = if (sense == Some(".T.")) != reverse {
            1.
        } else {
            -1.
        };
        let Axes {
            center,
            normal,
            u,
            v,
        } = self.axes(curve.args.get(1)?)?;
        let radius = curve.args.get(2)?.parse::<f64>().ok()? * self.scale;
        if !(radius > 0. && radius <= 10000.) {
            return None;
        }
        let angle = |p: Point| -> Option<f64> {
            let d = sub(p, center);
            if (norm(d) - radius).abs() > 0.005 || dot(d, normal).abs() > 0.005 {
                return None;
            }
            Some(atan2(dot(d, v), dot(d, u)))
        };
        let alpha = angle(a)?;
        let beta = angle(b)?;
        let span = if first == last {
            TAU
        } else {
            ((sign * (beta - alpha) % TAU) + TAU) % TAU
        };
        if span < 1e-7 {
            return None;
        }
        let origin = self.map(center);
        let reference = self.map(std::array::from_fn(|i| center[i] + normal[i]));
        let axis = sub(reference, origin);
        if (axis[2].abs() - 1.).abs() > 1e-8 || lines && hypot(axis[0], axis[1]) > 1e-8 {
            return None;
        }
        let point = |t: f64| -> Point {
            let (sin, cos) = trig(t);
            std::array::from_fn(|i| center[i] + radius * (cos * u[i] + sin * v[i]))
        };
        let error = if lines {
            norm(sub(point(alpha), a)).max(norm(sub(point(beta), b)))
        } else {
            0.
        };
        if error > 0.0001 {
            return None;
        }
        let step = 0.15_f64.min(2. * (1. - (0.001 - error) / radius).max(-1.).acos());
        let count = (if lines { 2 } else { 1 }).max((span / step).ceil() as usize);
        if count > 4096 {
            return None;
        }
        let mut points = Vec::with_capacity(count + 1);
        for i in 0..=count {
            let p = if i == 0 {
                a
            } else if i == count {
                b
            } else {
                point(alpha + sign * span * i as f64 / count as f64)
            };
            points.push(self.map(p));
        }
        segment.points = points;
        segment.circle = Some(Circle {
            center,
            normal,
            middle: point(alpha + sign * span / 2.),
            origin,
            radius,
            span,
            sweep: sign * span * axis[2].signum(),
        });
        Some(segment)
    }
    pub(super) fn horizontal_lines(&self) -> Vec<Value> {
        part21::ordered_curves(&self.records)
            .into_iter()
            .filter_map(|id| self.edge(id, &format!("step-{}", id.strip_prefix('#')?)))
            .collect()
    }

    fn edge(&self, id: &str, key: &str) -> Option<Value> {
        let Segment {
            mut points, circle, ..
        } = self
            .records
            .get_key_value(id)
            .and_then(|(&id, _)| self.segment(id, false, true))?;
        let (mut start, mut end) = (points[0], *points.last()?);
        if points
            .iter()
            .any(|&q| !edges::inside(q, self.size) || (q[2] - start[2]).abs() >= EPS)
            || hypot(end[0] - start[0], end[1] - start[1]) < 0.001
        {
            return None;
        }
        let reverse = edges::order(start, end) > 0.;
        if reverse {
            points.reverse();
            std::mem::swap(&mut start, &mut end);
        }
        let mut line = json!({"id":key,"a":start,"b":end});
        if let Some(Circle {
            origin,
            radius,
            sweep,
            ..
        }) = circle
        {
            let sweep = if reverse { -sweep } else { sweep };
            line["points"] = json!(points);
            line["arc"] = json!({"center":[origin[0],origin[1]],"radius":radius,"sweep":sweep});
        }
        Some(line)
    }
}

// A failed STEP read yields no eligible edges. Never fall back to the mesh
// or transfer an edge to another copy of the same source.
pub(super) fn read<T>(view: &edges::View, collect: impl FnOnce(&Reader<'_>) -> T) -> Option<T> {
    let edges::View {
        source,
        item,
        rows: placed,
        size,
    } = *view;
    read_source(
        &source["source"]["step"],
        &source["model"],
        item,
        placed,
        size,
        collect,
    )
    .ok()
}

pub(super) fn read_source<T>(
    step: &Value,
    original: &Value,
    item: &Value,
    placed: &[Value],
    size: Point,
    collect: impl FnOnce(&Reader<'_>) -> T,
) -> Check<T> {
    let align = "Não foi possível alinhar as arestas CAD à peça.";
    let data = step["data"].as_str().ok_or(align)?;
    if data.len() > 4 * (25usize * 1024 * 1024).div_ceil(3) {
        return Err(align.into());
    }
    let text = stripped(&decode_base64(data).ok_or(align)?).ok_or(align)?;
    let records =
        part21::table(&text).ok_or("O STEP excede o limite para leitura de perfis CAD.")?;
    let scale = part21::scale(&records)
        .ok_or("As unidades das arestas do STEP são ambíguas ou não são suportadas.")?;
    let translation =
        serde_json::from_value::<Point>(step["translationMM"].clone()).map_err(|_| align)?;
    let transform = Transform::from_mesh(original, item, placed).ok_or(align)?;
    let reader = Reader {
        records,
        scale,
        translation,
        transform,
        size,
    };
    reader
        .placements()
        .ok_or("Perfis de ocorrências STEP transformadas não são suportados.")?;
    Ok(collect(&reader))
}
pub(super) fn pool(view: &edges::View, lines: &[Value]) -> Option<HashMap<String, Value>> {
    let item = view.item;
    let prefix = format!("{}:step-", item["id"].as_str()?);
    read(view, |reader| {
        let ids = part21::curves(&reader.records);
        let mut result = HashMap::new();
        for saved in lines {
            let Some(key) = saved["id"].as_str() else {
                continue;
            };
            let Some(local) = key.strip_prefix(&prefix) else {
                continue;
            };
            let id = format!("#{local}");
            if !ids.contains(id.as_str()) || result.contains_key(key) {
                continue;
            }
            if let Some(edge) = reader.edge(&id, key) {
                result.insert(key.to_owned(), edge);
            }
        }
        result
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn step_transform_checks_count_and_every_vertex() {
        let model = json!({"triangles":[
            [0,0,0,1,0,0,1,1,0],
            [0,0,0,1,1,0,0,1,0]
        ]});
        let item = json!({"rotation":[0,0,0]});
        let mut placed = [
            json!([2, 3, -1, 3, 3, -1, 3, 4, -1]),
            json!([2, 3, -1, 3, 4, -1, 2, 4, -1]),
        ];
        let valid = |rows: &[Value]| Transform::from_mesh(&model, &item, rows).is_some();
        assert!(valid(&placed));
        assert!(!valid(&placed[..1]));
        placed[1][8] = json!(-1.0000005);
        assert!(valid(&placed));
        placed[1][8] = json!(-1.000002);
        assert!(!valid(&placed));
    }
}
