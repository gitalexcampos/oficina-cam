//! UI-7D2980227142, fixed assembly i1; see tests/parity/detail-scene.cjs
//! and detail-overlays.cjs for the observed cursor, G54 and display category.
use oficina_parity::editor::detail_readout::{detail_readout, InvalidReadout, ReadoutState};

#[test]
fn face_ready_is_active_and_stopped_without_a_contact() {
    let view = detail_readout(
        ReadoutState::Ready,
        0.,
        221.7826870151464,
        [-4.002, 0., 10.],
        0.,
    )
    .unwrap();
    assert_eq!(view.progress, 0);
    assert_eq!(view.percent, "0.0%");
    assert_eq!(view.time, "00:00 / 03:41");
    assert_eq!(view.position, "X -4.00   Y 0.00   Z 10.00");
    assert_eq!(view.volume, "Removido na região ≈ 0.00 cm³");
    assert_eq!(view.state, "Pausada · Pronta para simular");
    assert_eq!(view.play, "▶ Simular");
    assert_eq!(view.alert_title, "Sem alerta no trecho");
    assert_eq!(view.alert_hit, "");
    assert_eq!(view.contact, None);
}

#[test]
fn ball_four_uses_paused_time_and_region_volume_not_the_requested_end() {
    let view = detail_readout(
        ReadoutState::ShankPause,
        7.4767566064376565,
        288.29518944158207,
        [69.48176896239167, 3., -12.252817689623917],
        147.29899529558963,
    )
    .unwrap();
    assert_eq!(view.progress, 26);
    assert_eq!(view.percent, "2.6%");
    assert_eq!(view.time, "00:07 / 04:48");
    assert_eq!(view.position, "X 69.48   Y 3.00   Z -12.25");
    assert_eq!(view.volume, "Removido na região ≈ 0.15 cm³");
    assert_eq!(view.state, "Pausada · Corte em avanço");
    assert_eq!(view.play, "▶ Continuar simulação");
    assert_eq!(view.alert_title, "Pausa automática · Possível colisão");
    assert_eq!(
        view.alert_hit,
        "Haste / Material restante · X69.48 Y3.00 Z-12.25"
    );
    assert_eq!(
        view.contact.as_deref(),
        Some("Pausa automática · Possível colisão · Haste / Material restante")
    );
}

#[test]
fn metric_output_matches_js_decimal_ties_and_negative_zero() {
    let view = detail_readout(
        ReadoutState::ShankPause,
        1.,
        16.,
        [0.125, -0.125, 1.005],
        125.,
    )
    .unwrap();
    assert_eq!(view.progress, 63);
    assert_eq!(view.percent, "6.3%");
    assert_eq!(view.position, "X 0.13   Y -0.13   Z 1.00");
    assert_eq!(view.volume, "Removido na região ≈ 0.13 cm³");
    let view = detail_readout(ReadoutState::Ready, 0., 0., [-0., -0.004, 0.004], 0.).unwrap();
    assert_eq!(view.position, "X 0.00   Y -0.00   Z 0.00");
    assert_eq!(view.percent, "0.0%");
    assert_eq!(view.play, "↻ Reproduzir");
}

#[test]
fn time_is_floored_and_minutes_do_not_wrap() {
    let view = detail_readout(ReadoutState::ShankPause, 59.999, 6090.25, [0.; 3], 0.).unwrap();
    assert_eq!(view.time, "00:59 / 101:30");
    let view = detail_readout(ReadoutState::ShankPause, 99.999, 100., [0.; 3], 0.).unwrap();
    assert_eq!(view.percent, "100.0%");
    assert_eq!(view.progress, 1000);
    assert_eq!(view.play, "▶ Continuar simulação");
}

#[test]
fn rejects_nonfinite_or_inconsistent_snapshots() {
    for (state, time, duration, position, removed) in [
        (ReadoutState::Ready, 1., 2., 0., 0.),
        (ReadoutState::Ready, 0., 2., 0., 1.),
        (ReadoutState::ShankPause, 2., 2., 0., 0.),
        (ReadoutState::ShankPause, 1., 2., 0., -1.),
        (ReadoutState::ShankPause, 1., 2., f64::INFINITY, 0.),
        (ReadoutState::ShankPause, 1., f64::NAN, 0., 0.),
        (ReadoutState::ShankPause, f64::NAN, 2., 0., 0.),
    ] {
        assert_eq!(
            detail_readout(state, time, duration, [position; 3], removed),
            Err(InvalidReadout)
        );
    }
}
