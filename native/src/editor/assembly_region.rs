//! Presentation data for syncAssemblySimulation, independent of panel visibility.
//! The simulation owns the selected region. The caller resolves the catalog.

use crate::cam::assembly_region::Region;

#[derive(Clone, Copy)]
pub enum Simulation<'a> {
    Missing,
    Whole,
    Detail(&'a Region<'a>),
}

pub struct Labels<'a> {
    pub title: &'a str,
    pub entire: &'a str,
    pub hint: &'a str,
}

#[derive(Debug, PartialEq)]
pub struct Selector<'a> {
    pub title: &'a str,
    pub options: Vec<(&'a str, String)>,
    pub selected: &'a str,
    pub hint: &'a str,
    pub hint_hidden: bool,
}

#[derive(Debug, PartialEq)]
pub struct Update<'a> {
    pub quality_hidden: bool,
    /// None hides the field without replacing its previous contents.
    pub selector: Option<Selector<'a>>,
}

/// Return no update at all when this host has no region field.
/// A prepared simulation can populate the options before its panel opens.
pub fn update<'a>(
    field_present: bool,
    simulation: Simulation<'a>,
    parts: &[(&'a str, &'a str)],
    labels: Labels<'a>,
) -> Option<Update<'a>> {
    if !field_present {
        return None;
    }
    let detail = match simulation {
        Simulation::Detail(region) => Some(region.id),
        _ => None,
    };
    let selector = (!parts.is_empty() && !matches!(simulation, Simulation::Missing)).then(|| {
        let mut options = Vec::with_capacity(parts.len() + 1);
        options.push(("", labels.entire.to_owned()));
        for (index, &(id, name)) in parts.iter().enumerate() {
            options.push((id, format!("{} · {name}", index + 1)));
        }
        Selector {
            title: labels.title,
            options,
            selected: detail.unwrap_or(""),
            hint: labels.hint,
            hint_hidden: detail.is_none(),
        }
    });
    Some(Update {
        quality_hidden: detail.is_some(),
        selector,
    })
}
