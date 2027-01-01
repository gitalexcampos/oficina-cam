use super::{
    non_collinear,
    ImportError::{self, *},
    Triangle,
};

type Point = [f64; 2];
type Vertex = [f64; 3];

fn cross(a: Point, b: Point, c: Point) -> f64 {
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
}

fn within(a: Point, b: Point, p: Point) -> bool {
    (0..2).all(|i| p[i] >= a[i].min(b[i]) && p[i] <= a[i].max(b[i]))
}

// Project onto the dominant plane, preserving order, winding and concavity.
fn triangulate(v: &[Vertex], line: usize, out: &mut Vec<Triangle>) -> Result<(), ImportError> {
    let mut add = |a: usize, b: usize, c: usize| {
        let t = std::array::from_fn(|i| v[[a, b, c][i / 3]][i % 3]);
        if non_collinear(&t) {
            out.push(t)
        }
    };
    if v.len() == 3 {
        add(0, 1, 2);
        return Ok(());
    }
    let local: Vec<Vertex> = v
        .iter()
        .map(|p| std::array::from_fn(|i| p[i] - v[0][i]))
        .collect();
    let mut normal = [0f64; 3];
    for (i, a) in local.iter().enumerate() {
        let b = local[(i + 1) % local.len()];
        for (k, component) in normal.iter_mut().enumerate() {
            let x = (k + 1) % 3;
            let y = (k + 2) % 3;
            *component += a[x] * b[y] - a[y] * b[x];
        }
    }
    let axis = (1..3).fold(0, |j, i| {
        if normal[i].abs() > normal[j].abs() {
            i
        } else {
            j
        }
    });
    let sign = normal[axis].signum();
    let p: Vec<_> = local
        .iter()
        .map(|v| [v[(axis + 1) % 3], v[(axis + 2) % 3]])
        .collect();
    let scale = p.iter().flatten().fold(0f64, |n, x| n.max(x.abs()));
    let eps = scale * scale * 1e-12;
    if normal[axis].abs() <= eps {
        return Err(InvalidFace(line));
    }
    for i in 0..p.len() {
        let (a, b) = (p[i], p[(i + 1) % p.len()]);
        for j in i + 2..p.len() {
            if i == 0 && j + 1 == p.len() {
                continue;
            }
            let (c, d) = (p[j], p[(j + 1) % p.len()]);
            let (x, y, z, w) = (
                cross(a, b, c),
                cross(a, b, d),
                cross(c, d, a),
                cross(c, d, b),
            );
            if x * y < 0. && z * w < 0.
                || x.abs() <= eps && within(a, b, c)
                || y.abs() <= eps && within(a, b, d)
                || z.abs() <= eps && within(c, d, a)
                || w.abs() <= eps && within(c, d, b)
            {
                return Err(InvalidFace(line));
            }
        }
    }
    let mut ring: Vec<_> = (0..v.len()).collect();
    while ring.len() > 3 {
        let n = ring.len();
        let j = (0..n)
            .find(|&j| {
                let (a, b, c) = (ring[(j + n - 1) % n], ring[j], ring[(j + 1) % n]);
                let turn = sign * cross(p[a], p[b], p[c]);
                if turn.abs() <= eps && within(p[a], p[c], p[b]) {
                    return true;
                }
                if turn <= eps {
                    return false;
                }
                if ring.iter().any(|&i| {
                    i != a
                        && i != b
                        && i != c
                        && [
                            cross(p[a], p[b], p[i]),
                            cross(p[b], p[c], p[i]),
                            cross(p[c], p[a], p[i]),
                        ]
                        .iter()
                        .all(|x| sign * x >= -eps)
                }) {
                    return false;
                }
                add(a, b, c);
                true
            })
            .ok_or(InvalidFace(line))?;
        ring.remove(j);
    }
    add(ring[0], ring[1], ring[2]);
    Ok(())
}

fn index(s: &str, line: usize, len: usize) -> Result<usize, ImportError> {
    let digits = |s: &str| {
        let n = s.strip_prefix(['+', '-']).unwrap_or(s);
        !n.is_empty() && n.bytes().all(|c| c.is_ascii_digit())
    };
    let mut parts = s.split('/');
    let first = parts.next().unwrap();
    if !digits(first)
        || !match (parts.next(), parts.next(), parts.next()) {
            (None, None, None) => true,
            (Some(a), None, None) => digits(a),
            (Some(a), Some(b), None) => (a.is_empty() || digits(a)) && digits(b),
            _ => false,
        }
    {
        return Err(InvalidIndex(line));
    }
    let i = first.parse::<i64>().map_err(|_| MissingVertex(line))?;
    let pos = if i < 0 { len as i64 + i } else { i - 1 };
    if pos < 0 || pos >= len as i64 {
        return Err(MissingVertex(line));
    }
    Ok(pos as usize)
}

pub(super) fn read(bytes: &[u8]) -> Result<Vec<Triangle>, ImportError> {
    let mut vertices = Vec::new();
    let mut triangles = Vec::new();
    let mut work = 0;
    let text = String::from_utf8_lossy(bytes)
        .replace("\r\n", "\n")
        .replace("\\\n", " ")
        .replace('\r', "\n");
    for (row, s) in text.trim_start_matches('\u{feff}').split('\n').enumerate() {
        let line = row + 1;
        let mut words = s.split('#').next().unwrap().split_whitespace();
        match words.next() {
            Some("v") => {
                let fields: Vec<_> = words.take(5).collect();
                let value = |i| {
                    fields
                        .get(i)
                        .and_then(|s: &&str| s.parse::<f64>().ok())
                        .filter(|v| v.is_finite())
                        .ok_or(InvalidVertex(line))
                };
                let w = if fields.len() == 4 { value(3)? } else { 1. };
                let v = [value(0)? / w, value(1)? / w, value(2)? / w];
                if !v.iter().all(|n| n.abs() <= 1e12) {
                    return Err(InvalidVertex(line));
                }
                if vertices.len() >= 750_000 {
                    return Err(VertexLimit);
                }
                vertices.push(v);
            }
            Some("f") => {
                let fields: Vec<_> = words.take(513).collect();
                let n = fields.len();
                if !(3..=512).contains(&n) {
                    return Err(FaceSize);
                }
                if n > 3 {
                    work += n * n;
                    if work > 20_000_000 {
                        return Err(Complexity);
                    }
                }
                let ids = fields
                    .iter()
                    .map(|s| index(s, line, vertices.len()))
                    .collect::<Result<Vec<_>, _>>()?;
                if ids.iter().enumerate().any(|(j, id)| ids[..j].contains(id)) {
                    return Err(RepeatedVertex(line));
                }
                let face: Vec<_> = ids.iter().map(|&i| vertices[i]).collect();
                triangulate(&face, line, &mut triangles)?;
                if triangles.len() > 250_000 {
                    return Err(TriangleLimit(triangles.len()));
                }
            }
            _ => {}
        }
    }
    if triangles.is_empty() {
        return Err(Empty);
    }
    Ok(triangles)
}
