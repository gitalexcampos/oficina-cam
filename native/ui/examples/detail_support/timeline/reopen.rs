//! Rebuild the checked XYZ simulation from the editor's current calculation.
use super::{
    assembly::{Assembly, ReopenSeed},
    inspection::Inspection,
    panel::Panel,
    readouts,
    transport::Transport,
    Buttons, Player, Scene,
};
use egui::Context;
use egui_wgpu::RenderState;
use oficina_parity::{
    cam::whole_grid::Quality,
    editor::{assembly_region::Display, detail_readout::display_unit::DisplayUnit},
};
use oficina_ui::{
    legend::Legend,
    localization::Language,
    region_fields::Choice,
    render::{simulation_model::SimulationModel, simulation_paths::SimulationPaths},
    simulation_inspector::{Inspector, Visibility},
    timeline::Timeline,
};

#[derive(Clone)]
pub(super) struct Setup {
    pub renderer: RenderState,
    pub tablet: bool,
    pub mounting: [f64; 17],
    pub duration: f64,
}

#[derive(Clone, Copy)]
struct Preferences {
    quality: Quality,
    display: Display,
    manual: bool,
    speed: u16,
    material: usize,
    lighting_open: bool,
    grazing: bool,
    angle: u16,
    contrast: u8,
    visibility: Visibility,
}

pub(super) struct Reopen {
    source: ReopenSeed,
    setup: Setup,
    preferences: Preferences,
    last_note: String,
    editor_features: Option<[usize; 3]>,
}

impl Preferences {
    fn inspector(&self, tablet: bool, unit: DisplayUnit, language: Language) -> Inspector {
        let prefs = self;
        let mut inspector = Inspector::new(tablet);
        inspector.unit = unit;
        inspector.open = prefs.lighting_open;
        inspector.lighting.language = language;
        inspector.lighting.grazing = prefs.grazing;
        inspector.lighting.angle = prefs.angle;
        inspector.lighting.contrast = prefs.contrast;
        inspector
            .material
            .restore_index(prefs.material)
            .expect("saved inspector material index");
        inspector
    }
}

pub(super) struct Prepared {
    scene: Scene,
    assembly: Assembly,
    setup: Setup,
    preferences: Preferences,
    editor_features: Option<[usize; 3]>,
}

impl Reopen {
    /// Retirement keeps the result and preferences only. The editor still owns
    /// its navigation controls and the two display buffers.
    pub(super) fn take(player: &mut Player, info: &mut Inspection) -> Option<Self> {
        let assembly = player.assembly.as_ref()?;
        if assembly.region.is_some()
            || assembly.quality != Quality::Detail
            || info.finish_edits != 0
            || info.router.is_some()
            || info.panel.machine.checked
            || info.model.is_none()
            || !info.state.tool
        {
            return None;
        }
        let preferences = Preferences {
            quality: assembly.quality,
            display: assembly.display,
            manual: player.transport.manual,
            speed: player.transport.speed,
            material: info.panel.material.index(),
            lighting_open: info.panel.open,
            grazing: info.panel.lighting.grazing,
            angle: info.panel.lighting.angle,
            contrast: info.panel.lighting.contrast,
            visibility: Visibility {
                paths: false,
                ..info.state
            },
        };
        Some(Self {
            source: player.assembly.take()?.into_reopen_seed(),
            setup: Setup {
                renderer: player.renderer.clone(),
                tablet: player.tablet,
                mounting: player.mounting,
                duration: player.duration,
            },
            preferences,
            last_note: info.panel.end.note.clone(),
            editor_features: info.editor_features,
        })
    }

    pub(super) fn duration(&self) -> f64 {
        self.setup.duration
    }

    /// Drop the calculation, retaining presentation preferences only.
    pub(super) fn invalidate(
        self,
        unit: DisplayUnit,
        language: Language,
    ) -> (
        Inspector,
        oficina_ui::simulation_inspector::EmptyPreferences,
    ) {
        let p = self.preferences;
        (
            p.inspector(self.setup.tablet, unit, language),
            oficina_ui::simulation_inspector::EmptyPreferences {
                quality: p.quality,
                display: p.display,
                visibility: p.visibility,
                note: self.last_note,
            },
        )
    }

    /// Prepare the stock and cursor before consuming any editor display data.
    /// The caller validates the project result and binds the current camera.
    pub(super) fn prepare(
        &self,
        ctx: &Context,
        buttons: &mut Buttons,
        has_paths: bool,
    ) -> Result<Prepared, String> {
        if !has_paths {
            return Err("Calcule uma operação ou adicione operações à sequência.".into());
        }
        let mut assembly = Assembly::from_reopen_seed(&self.source);
        assembly.display = self.preferences.display;
        let scene = assembly
            .build(
                ctx,
                &self.setup.renderer,
                buttons,
                &self.setup.mounting,
                0.,
                Choice::Quality(self.preferences.quality),
            )
            .map_err(|error| format!("seek: {error:?}"))?;
        Ok(Prepared {
            scene,
            assembly,
            setup: self.setup.clone(),
            preferences: self.preferences,
            editor_features: self.editor_features,
        })
    }
}

impl Prepared {
    pub(super) fn into_player(
        self,
        ctx: &Context,
        (model, paths): (SimulationModel, SimulationPaths),
        (panel, legend, buttons): (Panel, Legend, Buttons),
        unit: DisplayUnit,
        language: Language,
    ) -> Player {
        let prefs = self.preferences;
        let inspector = prefs.inspector(self.setup.tablet, unit, language);
        let scroll_at_stop = if self.setup.tablet {
            self.assembly.first_stop_scroll()
        } else {
            0.
        };
        let upper = self.scene.overlays.as_ref().unwrap().view.upper;
        let mut player = Player::from_built(
            ctx,
            self.setup,
            self.scene,
            Some(self.assembly),
            buttons,
            panel,
        );
        player.legend = legend;
        player.transport.manual = prefs.manual;
        player.transport.speed = prefs.speed;
        player.inspection = Some(Inspection {
            panel: inspector,
            state: prefs.visibility,
            paths,
            model: Some(model),
            editor_features: self.editor_features,
            painted: None,
            rendered: [false; 3],
            edits: 0,
            finish_edits: 0,
            scroll_at_stop,
            initial_scroll: Some(0.),
            upper,
            router: None,
            drawn_machine: false,
            paused: false,
        });
        player.describe();
        player
    }
}

impl Player {
    pub(super) fn from_built(
        ctx: &Context,
        setup: Setup,
        mut scene: Scene,
        assembly: Option<Assembly>,
        buttons: Buttons,
        panel: Panel,
    ) -> Self {
        let mut readout = readouts::values(
            &scene.playback,
            setup.duration,
            setup.mounting[9..12].try_into().unwrap(),
            scene.contact,
        );
        if assembly.is_some() {
            readout
                .set_whole_volume(scene.playback.material().removed())
                .unwrap();
        }
        scene.report.message = readout.contact.clone();
        Self {
            scene,
            inspection: None,
            transport: Transport::new(ctx),
            contacts: Default::default(),
            buttons,
            assembly,
            panel,
            legend: Default::default(),
            legend_state: Default::default(),
            renderer: setup.renderer,
            timeline: Timeline::default(),
            tablet: setup.tablet,
            mounting: setup.mounting,
            duration: setup.duration,
            readout,
            saved: None,
            requested: None,
            values: vec![],
        }
    }
}
