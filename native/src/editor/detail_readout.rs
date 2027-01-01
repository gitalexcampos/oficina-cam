//! pt-BR text for the active XYZ detail timeline in mm.
//! Single operation with no program suffix. No commands, playback, monitor
//! decisions or unit conversion. These labels never feed geometry or NC.

pub mod display_unit;

/// Resolved by the caller from the live cursor and monitor, never inferred
/// from coordinates, elapsed time, progress or the amount removed.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ReadoutState {
    /// Ready, with a complete assembly and no alert.
    Ready,
    /// Programmed dwell, with no material removal.
    Dwell,
    /// The end of a linear plunge is still above the stock.
    Travel,
    /// Linear plunge into the original stock envelope.
    Entry,
    /// Linear feed before any automatic stop.
    Feed,
    /// Confirmed automatic pause, shank versus remaining material, display
    /// kind cut. Not for a near miss, entry, travel or conservative limit.
    ShankPause,
    /// Confirmed collision still visible after the explicit Continue action.
    ShankAcknowledged,
}

#[derive(Debug, PartialEq, Eq)]
pub struct DetailReadout {
    pub progress: u16,
    pub percent: String,
    pub time: String,
    pub position: String,
    pub volume: String,
    pub state: String,
    pub play: &'static str,
    pub collision: bool,
    pub alert_title: &'static str,
    pub alert_hit: String,
    /// The contact banner is visible only with the timeline.
    pub contact: Option<String>,
}

#[derive(Debug, PartialEq, Eq)]
pub struct InvalidReadout;

// Number.toFixed breaks exact ties away from zero. Scale the significand
// before rounding, as in face_preview::decimal3, retaining trailing zeroes
// and the sign of negative values rounded to zero (but not actual -0).
fn fixed(value: f64, places: usize) -> String {
    let bits = value.abs().to_bits();
    let shift = 1075 - (bits >> 52) as i32;
    let scale = 10_u128.pow(places as u32);
    let scaled = u128::from((1 << 52) | (bits & ((1 << 52) - 1))) * scale;
    let units = if shift >= 128 {
        0
    } else if shift > 0 {
        (scaled >> shift) + ((scaled >> (shift - 1)) & 1)
    } else {
        scaled << -shift
    };
    let sign = if value < 0. { "-" } else { "" };
    format!("{sign}{}.{:0places$}", units / scale, units % scale)
}

fn clock(seconds: f64) -> String {
    let whole = seconds.floor() as u64;
    format!("{:02}:{:02}", whole / 60, whole % 60)
}

fn volume_text(removed: f64, regional: bool) -> String {
    let label = if regional {
        "Removido na região"
    } else {
        "Removido"
    };
    format!("{label} ≈ {} cm³", fixed(removed / 1000., 2))
}
impl DetailReadout {
    /// app.js:3026. Pending material takes precedence over the playback
    /// prefix, without clearing a contact, progress or the pause control.
    pub fn mark_material_pending(&mut self) {
        if let Some((_, kind)) = self.state.split_once(" · ") {
            self.state = format!("Atualizando material… · {kind}");
        }
    }

    /// app.js:3025. Use the same unrounded volume as the active material.
    pub fn set_whole_volume(&mut self, removed: f64) -> Result<(), InvalidReadout> {
        if !removed.is_finite() || removed < 0. || removed / 1000. >= 1e21 {
            return Err(InvalidReadout);
        }
        self.volume = volume_text(removed, false);
        Ok(())
    }
}

/// app.js:3019-3026, simulation-alerts.js:41-74 and unit-display.js:7-18.
/// xyz must already be in work coordinates (toWork), removed is the regional
/// volume in mm³. The host retains the unrounded values for any other units.
pub fn detail_readout(
    state: ReadoutState,
    time: f64,
    duration: f64,
    xyz: [f64; 3],
    removed: f64,
) -> Result<DetailReadout, InvalidReadout> {
    if !duration.is_finite()
        || duration > 9_007_199_254_740_991.
        || !(0.0..=duration).contains(&time)
        || !xyz.into_iter().all(|v| v.abs() < 1e21)
        || !removed.is_finite()
        || removed < 0.
        || removed / 1000. >= 1e21
        || state == ReadoutState::Ready && (time != 0. || removed != 0.)
        || matches!(
            state,
            ReadoutState::ShankPause | ReadoutState::ShankAcknowledged
        ) && time >= duration - 1e-9
    {
        return Err(InvalidReadout);
    }
    let pct = if duration == 0. { 0. } else { time / duration };
    let [x, y, z] = xyz.map(|v| fixed(v, 2));
    let (label, play, alert_title, alert_hit, contact) = match state {
        ReadoutState::Ready => (
            "Pronta para simular",
            if time >= duration {
                "↻ Reproduzir"
            } else {
                "▶ Simular"
            },
            "Sem alerta no trecho",
            String::new(),
            None,
        ),
        ReadoutState::Dwell | ReadoutState::Travel | ReadoutState::Entry | ReadoutState::Feed => {
            if time <= 0. || time >= duration {
                return Err(InvalidReadout);
            }
            let state = match state {
                ReadoutState::Dwell => "Pausa programada",
                ReadoutState::Travel => "Deslocamento / fora do bloco",
                ReadoutState::Feed => "Corte em avanço",
                _ => "Entrada em hélice / rampa / mergulho",
            };
            (
                state,
                "▶ Simular",
                "Sem alerta no trecho",
                String::new(),
                None,
            )
        }
        ReadoutState::ShankPause | ReadoutState::ShankAcknowledged => {
            let paused = state == ReadoutState::ShankPause;
            let title = if paused {
                "Pausa automática · Possível colisão"
            } else {
                "Possível colisão"
            };
            let pair = "Haste / Material restante";
            (
                "Corte em avanço",
                if paused {
                    "▶ Continuar simulação"
                } else {
                    "▶ Simular"
                },
                title,
                format!("{pair} · X{x} Y{y} Z{z}"),
                Some(format!("{title} · {pair}")),
            )
        }
    };
    Ok(DetailReadout {
        progress: (pct * 1000.).round() as u16,
        percent: format!("{}%", fixed(pct * 100., 1)),
        time: format!("{} / {}", clock(time), clock(duration)),
        position: format!("X {x}   Y {y}   Z {z}"),
        volume: volume_text(removed, true),
        state: format!("Pausada · {label}"),
        play,
        collision: matches!(
            state,
            ReadoutState::ShankPause | ReadoutState::ShankAcknowledged
        ),
        alert_title,
        alert_hit,
        contact,
    })
}

/// The caller owns the playback clock and the current shank monitor event.
/// For a published frame, warning changes the banner, not the run state.
pub fn frame_readout(
    state: ReadoutState,
    time: f64,
    duration: f64,
    xyz: [f64; 3],
    removed: f64,
    playing: bool,
    near: bool,
) -> Result<DetailReadout, InvalidReadout> {
    let mut text = detail_readout(state, time, duration, xyz, removed)?;
    if (state == ReadoutState::ShankPause && (playing || near))
        || (playing && time >= duration)
        || (near && !matches!(state, ReadoutState::Entry | ReadoutState::Feed))
    {
        return Err(InvalidReadout);
    }
    if playing {
        text.play = "Ⅱ Pausar";
        text.state = text.state.replacen("Pausada · ", "Reproduzindo · ", 1);
    }
    if near {
        text.alert_title = "Proximidade";
        text.alert_hit = "Haste / Material restante".into();
        text.contact = Some(format!("{} · {}", text.alert_title, text.alert_hit));
    }
    Ok(text)
}

#[test]
fn approach_allows_playback_but_a_collision_must_stop() {
    let make = |state, playing, near| {
        frame_readout(state, 7.23, 288., [69.5, 3., -11.08], 132., playing, near)
    };
    let entry = make(ReadoutState::Entry, true, true).unwrap();
    assert_eq!(
        entry.state,
        "Reproduzindo · Entrada em hélice / rampa / mergulho"
    );
    assert_eq!(entry.play, "Ⅱ Pausar");
    assert_eq!(
        entry.contact.as_deref(),
        Some("Proximidade · Haste / Material restante")
    );
    assert_eq!(
        make(ReadoutState::Feed, false, true).unwrap().state,
        "Pausada · Corte em avanço"
    );
    assert!(make(ReadoutState::ShankPause, true, false).is_err());
    assert!(make(ReadoutState::ShankPause, false, true).is_err());
}

#[test]
fn explicit_continue_keeps_red_signal_and_coordinates() {
    let make = |playing, near| {
        frame_readout(
            ReadoutState::ShankAcknowledged,
            7.489671661366022,
            288.29518944158207,
            [69.42343671003458, 3., -12.252234367100346],
            151.88275602121587,
            playing,
            near,
        )
    };
    let active = make(true, false).unwrap();
    assert!(active.collision);
    assert_eq!(active.play, "Ⅱ Pausar");
    assert_eq!(active.alert_title, "Possível colisão");
    assert_eq!(
        active.alert_hit,
        "Haste / Material restante · X69.42 Y3.00 Z-12.25"
    );
    assert_eq!(
        active.contact.as_deref(),
        Some("Possível colisão · Haste / Material restante")
    );
    assert_eq!(make(false, false).unwrap().play, "▶ Simular");
    assert!(make(true, true).is_err());
}

#[test]
fn pending_stock_keeps_the_acknowledged_alert_and_pose() {
    let mut v = frame_readout(
        ReadoutState::ShankAcknowledged,
        7.489671661366022,
        288.29518944158207,
        [69.42343671003458, 3., -12.252234367100346],
        151.88275602121587,
        true,
        false,
    )
    .unwrap();
    let old = (v.position.clone(), v.contact.clone(), v.volume.clone());
    v.mark_material_pending();
    assert_eq!(v.state, "Atualizando material… · Corte em avanço");
    assert_eq!(v.play, "Ⅱ Pausar");
    assert_eq!(v.progress, 26);
    assert!(v.collision && v.contact.is_some());
    assert_eq!((v.position, v.contact, v.volume), old);
}

#[test]
fn volume_follows_selected_domain() {
    let mut v = detail_readout(
        ReadoutState::Entry,
        5.,
        288.,
        [69.5, 3., -0.86],
        3.9932508293602544,
    )
    .unwrap();
    assert_eq!(v.volume, "Removido na região ≈ 0.00 cm³");
    v.set_whole_volume(3.9932508293602544).unwrap();
    assert_eq!(v.volume, "Removido ≈ 0.00 cm³");
    v.set_whole_volume(147.29899529558963).unwrap();
    assert_eq!(v.volume, "Removido ≈ 0.15 cm³");
    assert!(v.set_whole_volume(f64::NAN).is_err());
    assert_eq!(v.volume, "Removido ≈ 0.15 cm³");
}
