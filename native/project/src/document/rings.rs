//! File identity of closed DXF wires. The existing Rust cutter kernel owns
//! intersection and containment. SVG paint and island membership belong here.
use super::*;
use crate::imports::Path;
use std::collections::HashMap;
#[derive(Default)]
pub(super) struct Selection {
    carving: Option<Vec<Ring>>,
    pockets: Option<Vec<Ring>>,
}
pub(crate) struct Ring {
    pub(crate) id: usize,
    group: u64,
    even: bool,
    pub(crate) area: f64,
    pub(crate) parents: Vec<usize>,
    pub(crate) invalid: bool,
}
fn painted(index: impl Iterator<Item = usize>, rings: &[Ring]) -> bool {
    let mut winding = HashMap::new();
    let mut nonzero = HashSet::new();
    for i in index {
        let r = &rings[i];
        *winding.entry(r.group).or_insert(0_i32) += r.area.signum() as i32;
        if !r.even {
            nonzero.insert(r.group);
        }
    }
    winding.iter().any(|(group, n)| {
        if nonzero.contains(group) {
            *n != 0
        } else {
            n % 2 != 0
        }
    })
}
fn bounds(path: &Path) -> [[f64; 2]; 2] {
    let mut b = [[f64::INFINITY; 2], [f64::NEG_INFINITY; 2]];
    for p in path.chains.iter().flatten() {
        for i in 0..2 {
            b[0][i] = b[0][i].min(p[i]);
            b[1][i] = b[1][i].max(p[i]);
        }
    }
    b
}
pub(crate) fn catalogue(d: &Value, paths: &[Path], profile: bool) -> Result<Vec<Ring>> {
    let mut rings = vec![];
    let mut wire = vec![];
    let mut branches = vec![];
    for (i, path) in paths.iter().enumerate() {
        if path.kind == "branched" && profile {
            branches.push(bounds(path));
        }
        let v = &d["vectorPaths"][i];
        if path.kind != "closed" || !profile && v["rule"] == "none" {
            continue;
        }
        let chain = path.chains.first().ok_or(Error::Geometry)?;
        let curved = v["approximated"] == true
            || path
                .segment_ids
                .iter()
                .any(|n| d["segments"][*n].get("c").is_some());
        wire.push((chain.as_slice(), curved));
        let area = chain
            .windows(2)
            .map(|p| p[0][0] * p[1][1] - p[1][0] * p[0][1])
            .sum::<f64>()
            / 2.;
        rings.push(Ring {
            id: path.id,
            group: v["group"].as_u64().unwrap_or(0),
            even: v["rule"] == "evenodd",
            area,
            parents: vec![],
            invalid: false,
        });
    }
    let flags = oficina_parity::drawing_topology(&wire, 0.002).ok_or(Error::Geometry)?;
    let n = rings.len();
    for i in 0..n {
        let mut parents: Vec<_> = (0..n)
            .filter(|&j| i != j && flags[i * n + j] != 0)
            .collect();
        parents.sort_by(|&a, &b| rings[a].area.abs().total_cmp(&rings[b].area.abs()));
        rings[i].parents = parents;
        rings[i].invalid = flags[i * n + i] != 0;
        if !branches.is_empty() {
            let b = bounds(
                paths
                    .iter()
                    .find(|p| p.id == rings[i].id)
                    .ok_or(Error::Geometry)?,
            );
            rings[i].invalid |= branches
                .iter()
                .any(|other| (0..2).all(|k| b[0][k] <= other[1][k] && b[1][k] >= other[0][k]));
        }
    }
    if profile {
        for i in 0..n {
            if rings[i].invalid {
                for j in rings[i].parents.clone() {
                    rings[j].invalid = true;
                }
            }
        }
    }
    let active: Vec<_> = rings
        .iter()
        .enumerate()
        .map(|(i, row)| {
            if profile || !d["vectorPaths"].is_array() || row.invalid {
                return true;
            }
            let outside = row.parents.iter().copied();
            painted(outside.clone(), &rings) != painted(outside.chain(std::iter::once(i)), &rings)
        })
        .collect();
    let ids: Vec<_> = rings.iter().map(|r| r.id).collect();
    for r in &mut rings {
        r.parents.retain(|&j| active[j]);
        for j in &mut r.parents {
            *j = ids[*j];
        }
    }
    Ok(rings
        .into_iter()
        .zip(active)
        .filter_map(|(r, on)| on.then_some(r))
        .collect())
}

impl Selection {
    pub(super) fn validate(&mut self, d: &Value, paths: &[Path], p: &Value) -> Result<()> {
        let profile = p.get("dxfPocketIslands").is_some();
        if !profile
            && (p["operation"] != "vcarve"
                || p["dxfProfileIds"].as_array().is_none_or(Vec::is_empty))
        {
            return Ok(());
        }
        let cache = if profile {
            &mut self.pockets
        } else {
            &mut self.carving
        };
        if cache.is_none() {
            *cache = Some(catalogue(d, paths, profile)?);
        }
        let rings = cache.as_ref().unwrap();
        let ids = list(&p["dxfProfileIds"], 40000)?;
        let mut selected = HashSet::new();
        for id in ids {
            check(selected.insert(integer(id, 0, 39999)? as usize))?;
        }
        let mut groups = HashMap::new();
        if profile {
            check(
                matches!(p["operation"].as_str(), Some("adaptive2d" | "contours2d"))
                    && p["areaMode"] == "dxf-profile",
            )?;
            let rows = list(&p["dxfPocketIslands"], ids.len())?;
            check(!rows.is_empty())?;
            for row in rows {
                let id = integer(&row["id"], 0, 39999)? as usize;
                let children = list(&row["islands"], 40000)?;
                check(
                    !children.is_empty()
                        && selected.contains(&id)
                        && groups.insert(id, children).is_none(),
                )?;
            }
        }
        for &id in &selected {
            let ring = rings.iter().find(|r| r.id == id).ok_or(Error::Geometry)?;
            check(!ring.invalid)?;
            let children = rings.iter().filter(|r| r.parents.first() == Some(&id));
            if profile {
                check(!ring.parents.iter().any(|i| selected.contains(i)))?;
                let actual = children.map(|r| Some(r.id as u64));
                let declared = groups
                    .get(&id)
                    .into_iter()
                    .flat_map(|a| a.iter().map(Value::as_u64));
                check(actual.eq(declared))?;
            } else {
                check(ring.parents.len() % 2 == 0 && !children.into_iter().any(|r| r.invalid))?;
            }
        }
        Ok(())
    }
}
