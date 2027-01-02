//! Part 21 topology for individual selections and complete planar profiles.
use crate::imports::identity::fields;
use std::collections::{HashMap, HashSet};

pub(super) struct Record<'a> {
    pub tag: &'a str,
    pub args: Vec<&'a str>,
    order: usize,
    body: &'a str,
}
pub(super) type Table<'a> = HashMap<&'a str, Record<'a>>;

pub(super) fn table(text: &str) -> Option<Table<'_>> {
    let mut out = Table::new();
    for row in text.split(';') {
        let Some((id, body)) = row.split_once('=') else {
            continue;
        };
        let id = id.trim();
        if !id.starts_with('#') || id.len() < 2 || !id[1..].bytes().all(|b| b.is_ascii_digit()) {
            continue;
        }
        if out.len() >= 500000 {
            return None;
        }
        let body = body.trim_start();
        let tag = body.split_once('(').map_or("", |(key, _)| key.trim_end());
        let args = if tag.is_empty() {
            Vec::new()
        } else {
            fields(body).unwrap_or_default()
        };
        // STEP Map iteration follows first insertion, including duplicate IDs.
        let order = out.get(id).map_or(out.len(), |r| r.order);
        out.insert(
            id,
            Record {
                tag,
                args,
                body,
                order,
            },
        );
    }
    Some(out)
}

pub(super) fn ordered<'a>(records: &Table<'a>, tag: &str) -> Vec<&'a str> {
    let mut entries: Vec<_> = records.iter().filter(|(_, r)| r.tag == tag).collect();
    entries.sort_unstable_by_key(|(_, r)| r.order);
    entries.into_iter().map(|(&id, _)| id).collect()
}

pub(super) fn refs(text: &str) -> impl Iterator<Item = &str> {
    text.match_indices('#').filter_map(|(i, _)| {
        let len = text[i + 1..].bytes().take_while(u8::is_ascii_digit).count();
        (len > 0).then(|| &text[i..i + 1 + len])
    })
}
fn compact(text: &str) -> String {
    text.chars().filter(|c| !c.is_whitespace()).collect()
}
fn factor(records: &Table, id: &str, converted: bool) -> Option<f64> {
    let raw = records.get(id)?.body;
    if !raw.contains("LENGTH_UNIT") {
        return None;
    }
    let text = compact(raw);
    if !text.contains("LENGTH_UNIT(") {
        return None;
    }
    // A length unit that cannot be resolved is ambiguous even if another
    // assigned context is valid. Only non-length records may be ignored.
    if let Some((prefix, _)) = text
        .split_once("SI_UNIT(")
        .and_then(|(_, tail)| tail.split_once(",.METRE."))
    {
        return Some(match prefix {
            "$" => 1000.,
            ".MILLI." => 1.,
            ".CENTI." => 10.,
            ".DECI." => 100.,
            ".MICRO." => 0.001,
            ".KILO." => 1e6,
            _ => f64::NAN,
        });
    }
    if converted {
        return Some(f64::NAN);
    }
    let value = || -> Option<f64> {
        let unit = text
            .split_once("CONVERSION_BASED_UNIT('',")?
            .1
            .split_once(')')?
            .0;
        let definition = compact(records.get(unit)?.body);
        let (n, rest) = if let Some((_, v)) = definition.split_once("LENGTH_MEASURE(") {
            v.split_once("),")?
        } else {
            definition
                .split_once("LENGTH_MEASURE_WITH_UNIT(")?
                .1
                .split_once(',')?
        };
        let source = rest.split_once(')')?.0;
        if source == id {
            return None;
        }
        Some(n.parse::<f64>().ok()? * factor(records, source, true)?)
    };
    Some(value().unwrap_or(f64::NAN))
}

pub(super) fn scale(records: &Table) -> Option<f64> {
    let mut value = None;
    for record in records.values() {
        if !record.body.contains("GLOBAL_UNIT_ASSIGNED_CONTEXT") {
            continue;
        }
        let body = compact(record.body);
        let (_, tail) = body.split_once("GLOBAL_UNIT_ASSIGNED_CONTEXT((")?;
        for id in refs(tail.split_once(')')?.0) {
            let Some(unit) = factor(records, id, false) else {
                continue;
            };
            if !unit.is_finite() || unit <= 0. || value.is_some_and(|v| v != unit) {
                return None;
            }
            value = Some(unit);
        }
    }
    value
}

pub(super) fn loop_edges<'a>(records: &Table<'a>, id: &str) -> Option<Vec<(&'a str, bool)>> {
    let ring = records.get(id)?;
    if ring.tag != "EDGE_LOOP" {
        return None;
    }
    let mut curves = Vec::new();
    for ref_id in refs(ring.args.get(1)?) {
        let oriented = records.get(ref_id)?;
        if curves.len() >= 2000 || oriented.tag != "ORIENTED_EDGE" {
            return None;
        }
        curves.push((*oriented.args.get(3)?, oriented.args.get(4) == Some(&".F.")));
    }
    Some(curves)
}

pub(super) fn curves<'a>(records: &Table<'a>) -> HashSet<&'a str> {
    ordered_curves(records).into_iter().collect()
}

// STEP uses the first occurrence on a face, in document and boundary order.
// Keeping the order matters for the hit test when projected distances tie.
pub(super) fn ordered_curves<'a>(records: &Table<'a>) -> Vec<&'a str> {
    let mut ids = Vec::new();
    let mut seen = HashSet::new();
    for key in ordered(records, "ADVANCED_FACE") {
        let face = &records[key];
        let Some(bounds) = face.args.get(1) else {
            continue;
        };
        for id in refs(bounds) {
            let Some(bound) = records.get(id) else {
                continue;
            };
            if !matches!(bound.tag, "FACE_BOUND" | "FACE_OUTER_BOUND") {
                continue;
            }
            if let Some(edges) = bound.args.get(1).and_then(|v| loop_edges(records, v)) {
                for (id, _) in edges {
                    if seen.insert(id) {
                        ids.push(id);
                    }
                }
            }
        }
    }
    ids
}
