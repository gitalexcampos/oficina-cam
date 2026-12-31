//! UI-7D2980227142. Parallel ball D4 on fixed assembly i1, mm and seconds.
//! Inputs from the full proposed motions of the portable detail-gpu capture.
//! No recorded stop, shortened motion or predicted stock is fed to the cursor.
#![cfg(feature = "region-playback")]

use oficina_parity::cam::{
    detail_seek::{DetailSeek, Kind, SeekError, Span},
    region_grid::DetailGrid,
    region_playback::DetailPlayback,
    region_seed::DetailSeed,
    segment_clock::{Motion, SegmentClock},
    shank_contact::Shank,
};

const DURATION: f64 = 288.29518944158207;
const START: [f64; 3] = [69.5, 3., 10.];
const ENTRY: [f64; 3] = [69.5, 3., -12.253];
const SHANK: Shank = Shank {
    flute: 12.,
    reach: 40.,
    radius: 2.,
};
const MOTIONS: [Span; 2] = [
    Span {
        from: START,
        to: ENTRY,
        clock: SegmentClock {
            start: 3.,
            end: 7.470891010582769,
            motion: Some(Motion {
                length: 22.253,
                entry_speed: 0.,
                exit_speed: 2.6683662650078674,
                peak_speed: 5.,
                acceleration: 150.,
                acceleration_time: 0.03333333333333333,
                cruise_time: 4.422013452349488,
                acceleration_distance: 0.08333333333333333,
            }),
        },
    },
    Span {
        from: ENTRY,
        to: [69., 3., -12.248],
        clock: SegmentClock {
            start: 7.470891010582769,
            end: 7.5366689552894925,
            motion: Some(Motion {
                length: 0.5000249993750312,
                entry_speed: 2.6683662650078674,
                exit_speed: 12.535057971016386,
                peak_speed: 12.535057971016386,
                acceleration: 150.,
                acceleration_time: 0.06577794470672346,
                cruise_time: 0.,
                acceleration_distance: 0.5000249993750313,
            }),
        },
    },
];

fn stock() -> DetailPlayback {
    let grid = DetailGrid {
        origin_xy: [0.; 2],
        cells: [576; 2],
        pitch: [0.125; 2],
        requested_spacing: 0.125,
        effective_spacing: 0.125,
        sampling_limited: false,
        undercut: false,
        barrel_bands: false,
    };
    let seed = DetailSeed {
        top: 0.,
        bottom: -14.53082010059234,
        initial_heights: vec![0.; 576 * 576],
        max_initial_height: 0.,
        source_resolution: None,
    };
    DetailPlayback::new(grid, seed).unwrap()
}

fn cursor() -> DetailSeek {
    DetailSeek::new(3., MOTIONS, 0., 2., SHANK, 1.).unwrap()
}

fn slider(value: u16) -> f64 {
    f64::from(value) / 1000. * DURATION
}

#[test]
fn paused_forward_seek_is_not_acknowledgement_and_backward_seek_replays_once() {
    let (mut sim, mut s) = (cursor(), stock());
    assert_eq!(sim.seek(&mut s, DURATION), Ok(false));
    assert!(sim.paused());
    assert_eq!(sim.kind(), Kind::Cut);
    assert_eq!(sim.index(), 2);
    assert_eq!(sim.time(), 7.4767566064376565);
    let tip = [69.48176896239167, 3., -12.252817689623917];
    assert_eq!(sim.position(), tip);
    let hit = sim.contact().unwrap();
    assert_eq!(hit.fraction, 0.03646207521665357);
    assert_eq!(hit.gap, 0.);
    assert_eq!(s.material().revision(), 3);
    assert_eq!(s.material().removed(), 147.29899529558963);
    let saved = s.material().heights().to_vec();
    let stop = sim.time();
    for (target, reached) in [(slider(26), false), (DURATION, false), (stop - 5e-9, true)] {
        assert_eq!(sim.seek(&mut s, target), Ok(reached));
        assert_eq!(sim.time(), stop);
        assert_eq!(sim.position(), tip);
        assert_eq!(sim.contact(), Some(hit));
        assert_eq!(s.material().revision(), 3);
        assert!(s.material().heights() == saved.as_slice());
    }

    assert_eq!(sim.seek(&mut s, slider(25)), Ok(true));
    assert_eq!(sim.time(), 7.207379736039552);
    assert_eq!((sim.index(), sim.kind()), (1, Kind::Plunge));
    assert!((sim.position()[2] + 10.953565346864426).abs() < 1e-12);
    assert_eq!(sim.contact(), None);
    assert_eq!(s.material().revision(), 5);
    assert!(s.material().removed() > 0. && s.material().removed() < 147.29899529558963);

    for target in [0., 0., -1.] {
        assert_eq!(sim.seek(&mut s, target), Ok(true));
        assert_eq!((sim.index(), sim.kind()), (0, Kind::Ready));
        assert_eq!(sim.position(), START);
        assert_eq!(s.material().revision(), 6);
        assert_eq!(s.material().removed(), 0.);
        assert!(s.material().heights().iter().all(|&z| z == 0.));
    }
    assert_eq!(sim.seek(&mut s, DURATION), Ok(false));
    assert_eq!(sim.time(), stop);
    assert_eq!(sim.position(), tip);
    assert_eq!(sim.contact(), Some(hit));
    assert_eq!(s.material().revision(), 8);
    assert!(s.material().heights() == saved.as_slice());
    sim.reset(&mut s);
    assert_eq!(sim.time(), 0.);
    assert_eq!(sim.contact(), None);
    assert_eq!(s.material().revision(), 9);
    sim.reset(&mut s);
    assert_eq!(s.material().revision(), 10);
}

#[test]
fn dwell_partial_plunge_and_approach_use_the_live_stock() {
    let (mut sim, mut s) = (cursor(), stock());
    assert_eq!(sim.seek(&mut s, 1e-9), Ok(true));
    assert_eq!(sim.kind(), Kind::Ready);
    assert_eq!(sim.seek(&mut s, slider(10)), Ok(true));
    assert_eq!((sim.kind(), sim.index()), (Kind::Dwell, 0));
    assert_eq!(sim.position(), START);
    assert_eq!(sim.seek(&mut s, 3. - 5e-10), Ok(true));
    assert_eq!((sim.kind(), sim.index()), (Kind::Dwell, 1));
    assert_eq!(sim.seek(&mut s, slider(17)), Ok(true));
    assert_eq!(sim.kind(), Kind::Plunge);
    assert!(sim.position()[2] > 0.);
    assert_eq!(s.material().revision(), 1);

    // Z -11.5 puts the shank 0.5 mm above the initial surface.
    let near_time = 3. + (21.5 + 1. / 12.) / 5.;
    assert_eq!(sim.seek(&mut s, near_time), Ok(true));
    let event = sim.contact().unwrap();
    assert!(!event.collision && !sim.paused());
    assert!((event.gap - 0.5).abs() < 1e-12);
    assert_eq!(s.material().revision(), 2);
    assert_eq!(sim.seek(&mut s, MOTIONS[0].clock.end), Ok(true));
    assert_eq!(sim.position(), ENTRY);
    assert_eq!(sim.index(), 2);
    assert_eq!(s.material().revision(), 3);
}

#[test]
fn partial_feed_stops_on_the_same_column_with_a_local_fraction() {
    let (mut sim, mut s) = (cursor(), stock());
    assert_eq!(sim.seek(&mut s, slider(26)), Ok(false));
    assert!(sim.paused());
    assert!(sim.contact().unwrap().fraction > 0.03646207521665357);
    assert!((sim.time() - 7.4767566064376565).abs() <= 1e-10);
    assert!((sim.position()[0] - 69.48176896239167).abs() < 1e-12);
    assert_eq!(s.material().revision(), 3);
    let stop = sim.time();
    assert_eq!(sim.seek(&mut s, stop - 2e-8), Ok(true));
    assert!(!sim.paused());
    assert!(sim.time() < stop);
}

#[test]
fn invalid_input_or_missing_contact_never_extrapolates() {
    let mut broken = MOTIONS;
    broken[1].from[0] += 0.01;
    assert!(DetailSeek::new(3., broken, 0., 2., SHANK, 1.).is_err());
    let mut s = stock();
    let longer = Shank {
        flute: 16.,
        ..SHANK
    };
    let mut sim = DetailSeek::new(3., MOTIONS, 0., 2., longer, 1.).unwrap();
    assert_eq!(sim.seek(&mut s, f64::NAN), Err(SeekError::InvalidTarget));
    assert_eq!(sim.seek(&mut s, DURATION), Err(SeekError::OutsidePrefix));
    assert_eq!(sim.time(), MOTIONS[1].clock.end);
    assert_eq!(sim.position(), MOTIONS[1].to);
    assert!(!sim.paused());
    let revision = s.material().revision();
    assert_eq!(sim.seek(&mut s, DURATION), Err(SeekError::OutsidePrefix));
    assert_eq!(s.material().revision(), revision);
}

#[test]
fn explicit_resume_is_bounded_and_rewind_forgets_acknowledgment() {
    use oficina_parity::editor::detail_player::{DetailPlayer, PlayError};
    let (mut sim, mut s) = (cursor(), stock());
    let mut player = DetailPlayer::default();
    assert_eq!(player.resume_contact(&mut sim), Err(PlayError::NoContact));
    sim.seek(&mut s, DURATION).unwrap();
    let stop = (sim.time(), sim.position(), sim.contact());
    let saved = s.material().heights().to_vec();
    let revision = s.material().revision();
    assert_eq!(player.start(&sim), Err(PlayError::Collision));
    player.resume_contact(&mut sim).unwrap();
    assert!(sim.acknowledged() && !sim.paused());
    assert_eq!(
        player.resume_contact(&mut sim),
        Err(PlayError::AlreadyPlaying)
    );
    player.frame(&mut sim, &mut s, DURATION, 100., 1.).unwrap();
    assert_eq!(
        player.frame(&mut sim, &mut s, DURATION, 200., 1.),
        Err(PlayError::Seek(SeekError::OutsidePrefix))
    );
    assert!(!player.playing());
    assert_eq!(player.resume_contact(&mut sim), Err(PlayError::Failed));
    assert_eq!((sim.time(), sim.position(), sim.contact()), stop);
    assert_eq!(s.material().revision(), revision);
    assert!(s.material().heights() == saved);
    sim.seek(&mut s, 0.).unwrap();
    assert!(!sim.acknowledged() && !sim.paused());
    sim.seek(&mut s, DURATION).unwrap();
    assert!(sim.paused());
    assert_eq!((sim.time(), sim.position(), sim.contact()), stop);
}

#[test]
fn only_contiguous_straight_feeds_before_playback() {
    let mut next = MOTIONS[1];
    next.from = next.to;
    next.to = [68.5, 3., -12.243];
    next.clock.start = MOTIONS[1].clock.end;
    next.clock.end = 7.569937052520276;
    next.clock.motion = None;
    assert!(cursor().with_linear_feeds(&[next]).is_ok());
    let mut broken = next;
    broken.clock.start += 0.001;
    assert!(cursor().with_linear_feeds(&[broken]).is_err());
    broken = next;
    broken.to[2] = -39.;
    assert!(cursor().with_linear_feeds(&[broken]).is_err());
    broken = next;
    broken.to[0] = f64::NAN;
    assert!(cursor().with_linear_feeds(&[broken]).is_err());
    let mut sim = cursor();
    sim.seek(&mut stock(), 1.).unwrap();
    assert!(sim.with_linear_feeds(&[next]).is_err());
}
