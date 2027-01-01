//! The desktop harness and the WebRunner share one playhead. In live mode
//! consume one host time per frame, even when egui runs multiple layout passes.
use super::{pause, DetailLayer, Kind, Overlays, Player, ReadoutState};
use egui::{Context, Rect};
use oficina_parity::{
    cam::detail_seek::SeekError,
    editor::{
        detail_player::{DetailPlayer, PlayError},
        detail_readout::frame_readout,
    },
};

// Scope limits of this experiment, never a substitute for a CAM contact.
// A refusal is visible to the runner and latches until explicit reset.
#[derive(Debug)]
pub(super) enum Refusal {
    UnverifiedContinuation,
    InactiveClock,
    Lighting(&'static str),
    Material(&'static str),
    Model(&'static str),
    Seek(SeekError),
    Clock(PlayError),
}
impl Refusal {
    fn message(&self) -> String {
        match self {
            Self::Seek(e) => format!("seek: {e:?}"),
            Self::Clock(e) => format!("clock: {e:?}"),
            Self::UnverifiedContinuation => "unverified continuation".into(),
            Self::Model(e) => format!("STL display: {e}"),
            Self::Material(e) => format!("stock material: {e}"),
            Self::Lighting(e) => format!("stock lighting: {e}"),
            Self::InactiveClock => "inactive clock".into(),
        }
    }
}

pub(super) struct Transport {
    pub clock: DetailPlayer,
    pub refusal: Option<Refusal>,
    pub speed: u16,
    pub play_box: Rect,
    pub manual: bool,
    pub drain: bool,
    pub context: Context,
    last_frame: Option<u64>,
    dirty: bool,
    label: &'static str,
}
impl Transport {
    pub fn new(ctx: &Context) -> Self {
        Self {
            clock: DetailPlayer::default(),
            refusal: None,
            speed: 50,
            play_box: Rect::NOTHING,
            manual: false,
            drain: false,
            context: ctx.clone(),
            last_frame: None,
            dirty: false,
            label: "G1 · corte",
        }
    }
}

impl Player {
    pub fn playback_refusal(&self) -> String {
        self.transport
            .refusal
            .as_ref()
            .map(Refusal::message)
            .unwrap_or_default()
    }

    pub(super) fn refuse(&mut self, reason: Refusal) {
        let t = &mut self.transport;
        t.refusal.get_or_insert(reason);
        t.drain = false;
        t.clock.pause(self.scene.cursor.as_ref().unwrap());
        self.describe();
        self.transport.context.request_repaint();
    }

    // The other hosts carry only two motions. Never offer Continue on the
    // automatic clock or if the next capped tick could exceed the input.
    pub(super) fn can_resume(&self) -> bool {
        let c = self.scene.cursor.as_ref().unwrap();
        self.transport.manual
            && self.transport.speed == 1
            && c.paused()
            && c.coverage_end() >= c.time() + 0.1
            && self.assembly.is_some()
    }

    pub(super) fn toggle(&mut self, ctx: &Context) {
        if self.transport.refusal.is_some() {
            return;
        }
        let resume = self.can_resume();
        let clock = &mut self.transport.clock;
        let cursor = self.scene.cursor.as_mut().unwrap();
        self.transport.drain = clock.playing();
        let result = if clock.playing() {
            clock.pause(cursor);
            Ok(())
        } else if cursor.paused() {
            // Keep the second stop's appearance, but the captured scenario
            // qualifies exactly one explicit acknowledgment per replay.
            if !resume || cursor.resumed_since_reset() {
                return self.refuse(Refusal::UnverifiedContinuation);
            }
            clock.resume_contact(cursor)
        } else {
            clock.start(cursor)
        };
        if let Err(e) = result {
            return self.refuse(Refusal::Clock(e));
        }
        self.transport.last_frame = Some(ctx.cumulative_frame_nr());
        self.describe();
        ctx.request_repaint();
    }

    pub(super) fn step(&mut self, now_ms: f64) {
        let t = &mut self.transport;
        if let Err(e) = t.clock.frame(
            self.scene.cursor.as_mut().unwrap(),
            &mut self.scene.playback,
            self.duration,
            now_ms,
            f64::from(t.speed),
        ) {
            return self.refuse(Refusal::Clock(e));
        }
        self.describe();
    }

    pub(super) fn animate(&mut self, ctx: &Context) {
        let frame = ctx.cumulative_frame_nr();
        if !self.transport.manual && (self.transport.clock.playing() || self.transport.drain) {
            if self.transport.last_frame != Some(frame) {
                self.transport.last_frame = Some(frame);
                let now = ctx.input(|i| i.time) * 1000.;
                if self.transport.drain {
                    self.finish_pause(now);
                } else {
                    self.step(now);
                }
                // Present the newly confirmed pose in this frame without a
                // second clock advance on the egui layout pass.
                ctx.request_discard("simulation frame confirmed");
            }
            ctx.request_repaint();
        }
    }

    pub fn finish_pause(&mut self, now_ms: f64) {
        assert!(self.transport.drain && !self.playing());
        self.transport.drain = false;
        self.step(now_ms);
        self.transport.context.request_repaint();
    }

    /// True when another projection of the same stock must be repainted.
    pub(super) fn present(&mut self, ctx: &Context) -> bool {
        if !self.transport.dirty {
            return false;
        }
        self.refresh(ctx);
        true
    }

    pub(super) fn describe(&mut self) {
        let scene = &mut self.scene;
        let cursor = scene.cursor.as_ref().unwrap();
        scene.contact = pause::paused(cursor);
        let view = &scene.overlays.as_ref().unwrap().view;
        let pos = cursor.position();
        // Fixed assembly, G54 zero, linear plunge inside the XY envelope.
        let (state, label) = match cursor.kind() {
            Kind::Ready => (ReadoutState::Ready, "Ponta da fresa"),
            Kind::Dwell => (ReadoutState::Dwell, "G1 · corte"),
            Kind::Plunge if pos[2] >= view.block.top => (ReadoutState::Travel, "Deslocamento"),
            Kind::Plunge => (ReadoutState::Entry, "G1 · entrada"),
            Kind::Cut if cursor.paused() => (ReadoutState::ShankPause, "G1 · corte"),
            Kind::Cut if cursor.acknowledged() => (ReadoutState::ShankAcknowledged, "G1 · corte"),
            Kind::Cut => (ReadoutState::Feed, "G1 · corte"),
        };
        self.readout = frame_readout(
            state,
            cursor.time(),
            self.duration,
            pos,
            scene.playback.material().removed(),
            self.transport.clock.playing(),
            cursor.contact().is_some_and(|hit| !hit.collision),
        )
        .unwrap();
        if self.transport.clock.updating_material() {
            self.readout.mark_material_pending();
        }
        if self.assembly.as_ref().is_some_and(|a| a.region.is_none()) {
            self.readout
                .set_whole_volume(scene.playback.material().removed())
                .unwrap();
        }
        if let Some(info) = &self.inspection {
            info.panel
                .unit
                .apply(&mut self.readout, pos, scene.playback.material().removed());
        }
        self.transport.label = label;
        self.transport.dirty = true;
        scene.report.message = self.readout.contact.clone();
        scene.report.rect.set(None);
    }

    fn refresh(&mut self, ctx: &Context) {
        let scene = &mut self.scene;
        let view = scene.overlays.take().unwrap().view;
        let cursor = scene.cursor.as_ref().unwrap();
        scene.layer =
            DetailLayer::prepare(ctx, &view, &scene.playback, Some(&self.renderer)).unwrap();
        let mut mounting = self.mounting;
        mounting[9..12].copy_from_slice(&cursor.position());
        let mut overlay = Overlays::new(view, &mounting, scene.contact, true);
        overlay.label = self.transport.label;
        overlay.set_near(cursor.contact().is_some_and(|e| !e.collision));
        scene.overlays = Some(overlay);
        self.transport.dirty = false;
    }
}
