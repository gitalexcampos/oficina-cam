//! Static pt-BR text for the active, settled XYZ detail timeline in mm.
//! Single operation with no program suffix. No commands, playback, monitor
//! decisions or unit conversion. These labels never feed geometry or NC.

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
    /// Confirmed automatic pause, shank versus remaining material, display
    /// kind cut. Not for a near miss, entry, travel or conservative limit.
    ShankPause,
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
        || state == ReadoutState::ShankPause && time >= duration - 1e-9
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
        ReadoutState::Dwell | ReadoutState::Travel | ReadoutState::Entry => {
            if time <= 0. || time >= duration {
                return Err(InvalidReadout);
            }
            let state = match state {
                ReadoutState::Dwell => "Pausa programada",
                ReadoutState::Travel => "Deslocamento / fora do bloco",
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
        ReadoutState::ShankPause => {
            let title = "Pausa automática · Possível colisão";
            let pair = "Haste / Material restante";
            (
                "Corte em avanço",
                "▶ Continuar simulação",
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
        volume: format!("Removido na região ≈ {} cm³", fixed(removed / 1000., 2)),
        state: format!("Pausada · {label}"),
        play,
        alert_title,
        alert_hit,
        contact,
    })
}
