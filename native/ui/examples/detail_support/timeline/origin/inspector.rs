//! The observer samples the same live drawer and stock as the navigation test.
use super::{Player, Probe};

impl Probe {
    pub fn inspector_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let mut row = self.dock_metrics(slot);
        if row.is_empty() {
            return row;
        }
        let player = self.player().or(slot).unwrap();
        let info = player.inspection.as_ref().unwrap();
        let panel = &info.panel;
        let flags = info.state;
        row.extend(
            [
                panel.open,
                flags.paths,
                flags.tool,
                player.legend.visible_planes(),
                !flags.tool,
            ]
            .map(f64::from),
        );
        row.extend([f64::from(panel.focused), f64::from(panel.ring)]);
        row.extend(panel.scroll().map(f64::from));
        let region = if panel.boxes[0].is_some() {
            player.assembly.as_ref().and_then(|a| a.region_box())
        } else {
            None
        };
        for r in panel.boxes.into_iter().chain([region]) {
            row.extend(r.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }));
        }
        row.extend(info.paths.counts().map(|n| n as f64));
        row.extend(info.rendered[..2].iter().copied().map(f64::from));
        row
    }

    pub fn holder_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let mut row = self.inspector_metrics(slot);
        if row.is_empty() {
            return row;
        }
        let info = self.player().or(slot).unwrap().inspection.as_ref().unwrap();
        row.extend([info.state.transparent, info.rendered[2]].map(f64::from));
        for r in info.panel.holder {
            row.extend(r.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }));
        }
        row
    }

    pub fn light_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let mut row = self.holder_metrics(slot);
        if row.is_empty() {
            return row;
        }
        let player = self.player().or(slot).unwrap();
        let light = &player.inspection.as_ref().unwrap().panel.lighting;
        row.extend([
            f64::from(light.grazing),
            f64::from(light.angle),
            f64::from(light.contrast),
            f64::from(light.focused),
            f64::from(light.ring),
        ]);
        for r in light.boxes {
            row.extend(r.map_or([-1.; 4], |r| {
                [r.left(), r.top(), r.width(), r.height()].map(f64::from)
            }));
        }
        row.extend(
            player
                .scene
                .layer
                .lighting()
                .expect("observer requires stock lighting")
                .map(f64::from),
        );
        row
    }

    pub fn material_metrics(&self, slot: Option<&Player>) -> Vec<f64> {
        let mut row = self.light_metrics(slot);
        if row.is_empty() {
            return row;
        }
        let player = self.player().or(slot).unwrap();
        let material = &player.inspection.as_ref().unwrap().panel.material;
        row.extend([
            material.index() as f64,
            f64::from(
                player
                    .scene
                    .layer
                    .material_id()
                    .expect("material requires GPU"),
            ),
            f64::from(material.focused),
            f64::from(material.ring),
        ]);
        row.extend(material.rect.map_or([-1.; 4], |r| {
            [r.left(), r.top(), r.width(), r.height()].map(f64::from)
        }));
        row
    }
}
