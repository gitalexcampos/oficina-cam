//! lateral.js: the end and the direction of a cut that enters sideways. The
//! picked point is a reference, never another place to go down or retract.
use super::lateral::Channel;
use super::*;
use crate::machining::leads::options::Leads;
use crate::machining::leads::selection::{bind, choose, markers, Access};
use crate::machining::leads::{fingerprint, geometry_key, INCOMPATIBLE};

/// The rows in the chosen direction, with the fields that the result carries.
/// On a male joint both shoulders of every level turn together.
pub(super) fn apply(
    p: &Value,
    channels: &[Channel],
    paths: Vec<Vec<Pose>>,
) -> Plan<(Vec<Vec<Pose>>, Option<[Value; 2]>)> {
    let Some(leads) = Leads::of(p)? else {
        return Ok((paths, None));
    };
    if !leads.plain() {
        return Err(INCOMPATIBLE.into());
    }
    let chains: Vec<_> = channels.iter().map(|pair| pair.as_slice()).collect();
    let bindings = bind(&leads, &chains)?;
    let male = p["jointType"] == "male";
    let hanger = p["slotMode"] == "hanger";
    let mut oriented = paths.clone();
    let mut marks = Vec::new();
    for (index, (&[a, b], binding)) in channels.iter().zip(&bindings).enumerate() {
        let row = paths.get(index).ok_or(INVALID)?;
        let blind = row.len() == 3 && !hanger;
        let same = blind || hanger || male;
        let along =
            (row[1][0] - row[0][0]) * (b[0] - a[0]) + (row[1][1] - row[0][1]) * (b[1] - a[1]);
        let start = usize::from(along < 0.);
        let access = [false, true].map(|reverse| {
            let first = if reverse { 1 - start } else { start };
            Access {
                entry: Some([a, b][first]),
                exit: Some([a, b][if same { first } else { 1 - first }]),
                reverse,
            }
        });
        // A blind slot has a single opening.
        let mut legal = |i: usize| Ok(!blind || !access[i].reverse);
        let best = choose(binding, &access, leads.reverse, 0.001, &mut legal)?;
        if access[best.index].reverse {
            if male {
                for (out, pass) in oriented.iter_mut().zip(&paths) {
                    *out = pass.iter().rev().copied().collect();
                }
            } else if hanger {
                oriented[index] = vec![row[1], row[0], row[1]];
            } else {
                oriented[index].reverse();
            }
        }
        let last = &oriented[if male { oriented.len() - 1 } else { index }];
        let ends = [oriented[index][0], last[last.len() - 1]];
        marks.extend(markers(binding, ends, best.met)?);
    }
    let key = json!(geometry_key(p));
    let proof = json!(fingerprint(&[&key, &p["leads"]]));
    Ok((oriented, Some([Value::Array(marks), proof])))
}

pub(super) fn record(result: &mut Value, found: Option<[Value; 2]>) {
    if let Some([marks, proof]) = found {
        result["leadMarkers"] = marks;
        result["lateralLeadProof"] = proof;
    }
}
