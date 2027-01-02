//! Component flood and selection toggle from chamfer-picking.js.
use super::*;
const LIMIT: &str = "Selecione no máximo 2.000 arestas por operação.";

fn endpoint(line: &Value, key: &str) -> Result<[f64; 3], String> {
    serde_json::from_value(line[key].clone()).map_err(|_| INVALID.into())
}

pub(in crate::machining) fn pick(input: &Value) -> Result<Value, String> {
    let lines = input["lines"].as_array().ok_or(INVALID)?;
    let seed = input["seed"].as_u64().ok_or(INVALID)?;
    if seed >= lines.len() as u64 {
        return Err(INVALID.into());
    }
    let seed = seed as usize;
    let mut queue = vec![seed];
    if input["single"] != true {
        let height = endpoint(&lines[seed], "a")?[2];
        let mut ends: HashMap<_, Vec<(usize, Point)>> = HashMap::new();
        for (i, line) in lines.iter().enumerate() {
            if (endpoint(line, "a")?[2] - height).abs() > 1e-7 {
                continue;
            }
            for key in ["a", "b"] {
                let [x, y, _] = endpoint(line, key)?;
                ends.entry(cell([x, y])).or_default().push((i, [x, y]));
            }
        }
        let mut seen = HashSet::from([seed]);
        let mut cursor = 0;
        while cursor < queue.len() {
            let i = queue[cursor];
            cursor += 1;
            for key in ["a", "b"] {
                let [u, v, _] = endpoint(&lines[i], key)?;
                let [x, y] = cell([u, v]);
                let mut next = None;
                for dx in -1..=1 {
                    for dy in -1..=1 {
                        let key = [x.saturating_add(dx), y.saturating_add(dy)];
                        for &(j, point) in ends.get(&key).into_iter().flatten() {
                            if i == j
                                || !same([u, v], point, radius(&lines[i]).max(radius(&lines[j])))
                            {
                                continue;
                            }
                            if next.replace(j).is_some() {
                                return Err(BRANCH.into());
                            }
                        }
                    }
                }
                if let Some(j) = next.filter(|j| seen.insert(*j)) {
                    if queue.len() == 2000 {
                        return Err(LIMIT.into());
                    }
                    queue.push(j);
                }
            }
        }
        let mut rows = vec![];
        for &i in &queue {
            let line = &lines[i];
            let mut row = json!({"closed":false,"z":line["a"][2]});
            for k in ["id", "arc"] {
                if let Some(v) = line.get(k) {
                    row[k] = v.clone();
                }
            }
            let two = [line["a"].clone(), line["b"].clone()];
            let points = line["points"]
                .as_array()
                .map_or(two.as_slice(), Vec::as_slice);
            row["points"] = Value::Array(points.iter().map(|p| json!([p[0], p[1]])).collect());
            rows.push(row);
        }
        let chains = chain(&rows)?;
        if chains.len() != 1 {
            return Err(BRANCH.into());
        }
        if input["closedOnly"] == true && chains[0]["closed"] != true {
            return Err(
                "A cadeia está aberta. Escolha Cadeia para selecionar um trecho aberto.".into(),
            );
        }
    }
    let selected = input["selected"].as_array().cloned().unwrap_or_default();
    let picked: Vec<_> = queue.iter().map(|&i| &lines[i]).collect();
    let selected = toggle(selected, &picked, input["referenceZ"].as_f64())?;
    Ok(json!({"picked":picked,"selected":selected}))
}

pub(in crate::machining) fn toggle(
    mut selected: Vec<Value>,
    picked: &[&Value],
    reference_z: Option<f64>,
) -> Result<Vec<Value>, String> {
    let ids: HashSet<_> = picked.iter().map(|v| &v["id"]).collect();
    let before: HashSet<_> = selected.iter().map(|v| v["id"].clone()).collect();
    let extra: Vec<_> = picked
        .iter()
        .copied()
        .filter(|v| !before.contains(&v["id"]))
        .collect();
    if extra.is_empty() {
        selected.retain(|v| !ids.contains(&v["id"]));
    } else {
        if extra.len() + selected.len() > 2000 {
            return Err(LIMIT.into());
        }
        if let Some(z) = reference_z {
            for v in &extra {
                if (endpoint(v, "a")?[2] - z).abs() > 0.001001 {
                    return Err(INVALID.into());
                }
            }
        }
        selected.extend(extra.into_iter().cloned());
    }
    Ok(selected)
}
