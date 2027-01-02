//! Host observations for the two input drivers. No setter for commands or project state.
use super::*;
use oficina_parity::editor::preferences::Language as Locale;
use oficina_parity::render::path_preview::{pack, Preview};

/// Same byte layout read by the evidence of both hosts.
fn transfer(preview: &Preview) -> Result<Vec<u8>, String> {
    let mut out = Vec::new();
    for v in [preview.count, preview.motion_count, preview.segments.len()] {
        out.extend((v as u32).to_le_bytes());
    }
    for (i, part) in &preview.segments {
        out.extend((*i as u32).to_le_bytes());
        out.push(part.category as u8);
        for v in part.start.into_iter().chain(part.end) {
            out.extend(v.to_le_bytes());
        }
    }
    out.extend(pack(preview)?);
    Ok(out)
}

impl App {
    pub fn gpu_details(&self) -> String {
        self.scene.gpu_details()
    }
    pub fn snapshot(&self) -> String {
        let phase = match (self.page, self.dialog) {
            (Page::Start, _) => "start",
            (Page::Area, _) => "area",
            (_, Some(Dialog::Preview)) => "calculating",
            (_, Some(Dialog::Recalculate)) => "recalculating",
            (_, Some(Dialog::Cancelled)) => "cancelled",
            (_, Some(Dialog::Done)) => "done",
            _ if self.chooser => "chooser",
            _ if self.client.active() && self.tab == Tab::Tool => "tool",
            _ if self.client.active() => "editor",
            _ => "workspace",
        };
        let rows = self
            .client
            .rows()
            .into_iter()
            .map(|r| {
                format!(
                    "{},{},{},{},{}",
                    r.id, r.state, r.diameter, r.selected, r.highlighted
                )
            })
            .collect::<Vec<_>>()
            .join("/");
        let camera = self.scene.camera;
        let (passes, points) = self
            .client
            .estimate()
            .map_or((0, 0), |t| (t.passes, t.points));
        let code = Locale::from(self.language).code();
        let (focus, rev, diameter) = (&self.focus, self.client.revision(), self.client.diameter());
        let (segments, changes, stale) = (self.scene.painted, self.scene.changes, self.stale);
        let (yaw, zoom) = (camera.angles[0], camera.projection.zoom);
        let editing = self.client.editing().unwrap_or(0);
        let dirty = self.dirty();
        let menu = self.nav.open();
        let tablet = self.tablet;
        let fault = self.failure.as_deref().unwrap_or("");
        format!(concat!(
            "phase={};lang={};focus={};editing={};rev={};dirty={};diameter={};rows={};passes={};points={};",
            "segments={};moves={};yaw={};zoom={};stale={};menu={};tablet={};fault={};tabs={};tab={};archive={}"
        ),phase,code,focus,editing,rev,dirty,diameter,rows,passes,points,segments,changes,yaw,zoom,stale,menu,tablet,fault,
            self.document_count(),self.number(),self.archive())
    }
    pub fn target(&self, id: &str) -> Vec<f32> {
        self.targets.get(id).map_or_else(Vec::new, |(r, enabled)| {
            vec![
                r.center().x,
                r.center().y,
                r.width(),
                r.height(),
                u8::from(*enabled) as f32,
            ]
        })
    }
    pub fn preview(&self) -> Vec<u8> {
        self.client
            .preview()
            .map_or_else(Vec::new, |p| transfer(p).expect("checked preview"))
    }
    pub fn bytes(&self) -> Vec<u8> {
        self.document_bytes()
    }
    pub fn area_state(&self) -> String {
        self.area.state()
    }
    pub fn area_paths(&self) -> Vec<f64> {
        self.area.paths()
    }
    pub fn area_targets(&self) -> Vec<f32> {
        self.area.targets()
    }
    pub fn hold(&mut self, hold: bool) {
        self.defer = hold;
        self.wake();
    }
}
