//! assembly.js nextPosition and duplicateInstance. This is the same ordered
//! search for an initial position in the stock, with no machining verdict.
use super::*;

struct Bounds {
    min: Point,
    max: Point,
}

fn next_position(
    mut row: Vec<Bounds>,
    index: usize,
    [w, d, h]: Point,
    size: Point,
    z: f64,
) -> Point {
    let base = &row[index];
    let [left, front, _] = base.min;
    let [right, back, _] = base.max;
    let fallback = [(size[0] - w) / 2., (size[1] - d) / 2., z];
    if z < -EPS || z + h > size[2] + EPS {
        return fallback;
    }
    row.sort_by(|a, b| {
        a.min[0]
            .partial_cmp(&b.min[0])
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    for gap in [5., 0.] {
        let candidates = [
            [right + gap, front],
            [left, back + gap],
            [left - gap - w, front],
            [left, front - gap - d],
        ];
        for [x, y] in candidates {
            if x >= -EPS
                && y >= -EPS
                && x + w <= size[0] + EPS
                && y + d <= size[1] + EPS
                && !row.iter().any(|b| {
                    x < b.max[0] + gap - EPS
                        && x + w > b.min[0] - gap + EPS
                        && y < b.max[1] + gap - EPS
                        && y + d > b.min[1] - gap + EPS
                })
            {
                return [x, y, z];
            }
        }
        let mut ys = vec![0.];
        ys.extend(row.iter().map(|b| b.max[1] + gap));
        ys.sort_by(f64::total_cmp);
        for y in ys {
            if y < -EPS || y + d > size[1] + EPS {
                continue;
            }
            let mut x: f64 = 0.;
            for b in &row {
                if y >= b.max[1] + gap - EPS || y + d <= b.min[1] - gap + EPS {
                    continue;
                }
                if x + w <= b.min[0] - gap + EPS {
                    break;
                }
                x = x.max(b.max[0] + gap);
            }
            if x + w <= size[0] + EPS {
                return [x, y, z];
            }
        }
    }
    if right + 5. <= 100000. {
        [right + 5., front, z]
    } else {
        fallback
    }
}

fn boxes(items: &[Value], before: &Value) -> Edit<Vec<Bounds>> {
    if items.len() >= 256 {
        return Err(LIMIT.into());
    }
    let mut boxes = Vec::with_capacity(items.len());
    for (i, item) in items.iter().enumerate() {
        let min = vector(&item["position"], -100000., 100000., POSITION)?;
        let extents = vector(&before["transforms"][i]["size"], 0., 100000., MODEL)?;
        let max = std::array::from_fn(|axis| min[axis] + extents[axis]);
        boxes.push(Bounds { min, max });
    }
    Ok(boxes)
}

fn sequence(items: &[Value], prefix: char) -> usize {
    let mut seq = 1;
    while items
        .iter()
        .any(|part| part["id"] == format!("{prefix}{seq}"))
    {
        seq += 1;
    }
    seq
}

// addAssemblyModel starts a new local source on the stock base. A duplicate
// instead inherits its anchor's height and original source identity.
pub(super) fn add(next: &mut Value, before: &Value, command: &Value) -> Edit<()> {
    let items = next["instances"].as_array().ok_or(BAD)?;
    let index = items
        .iter()
        .position(|part| part["id"] == next["selectedId"])
        .ok_or(BAD)?;
    let size = vector(&next["size"], 0.001, 100000., "assembly.size")?;
    let boxes = boxes(items, before)?;
    let model = &command["model"];
    let source = &command["source"];
    if !source["solidcraft"].is_null() {
        return Err("assembly.unsupported".into());
    }
    let span = bounds(&read(command)?, rotation([0.; 3])).1;
    let position = next_position(boxes, index, span, size, 0.);
    let id = format!("i{}", sequence(items, 'i'));
    let sources = next["sources"].as_array_mut().ok_or(BAD)?;
    let source_id = format!("s{}", sequence(sources, 's'));
    let label = name(command, &source_id)?;
    sources.push(json!({"id":source_id,"model":model,"source":source,"name":label}));
    next["instances"].as_array_mut().ok_or(BAD)?.push(json!({
        "id":id,"sourceId":source_id,"name":label,"position":position,"rotation":[0,0,0]
    }));
    next["selectedId"] = json!(id);
    Ok(())
}

pub(super) fn apply(
    next: &mut Value,
    index: usize,
    before: &Value,
    span: Point,
    size: Point,
) -> Edit<()> {
    let items = next["instances"].as_array_mut().ok_or(BAD)?;
    let boxes = boxes(items, before)?;
    let z = boxes[index].min[2];
    let position = next_position(boxes, index, span, size, z);
    let seq = sequence(items, 'i');
    let item = copy_of(&items[index], seq, position)?;
    let selected = item["id"].clone();
    items.push(item);
    next["selectedId"] = selected;
    Ok(())
}
