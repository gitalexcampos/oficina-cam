//! Differential fixture for the first explicit simulation resume. Shared
//! between Windows and WebAssembly. Only unmodified linear program records
//! and measured frame timestamps enter the probe, never the expected stops.
use oficina_parity::{
    cam::{
        detail_seek::{DetailSeek, Span},
        region_grid::{Band, Stage},
        region_playback::DetailPlayback,
        segment_clock::{Motion, SegmentClock},
        shank_contact::Shank,
        whole_grid::Quality,
    },
    editor::{detail_player::DetailPlayer, region_inspector::RegionInspector},
};

pub const INPUT: usize = 10 + 30 * 16 + 2;

fn span(s: &[f64]) -> Span {
    assert!(s[8] > 0.);
    Span {
        from: s[..3].try_into().unwrap(),
        to: s[3..6].try_into().unwrap(),
        clock: SegmentClock {
            start: s[6],
            end: s[7],
            motion: Some(Motion {
                length: s[8],
                entry_speed: s[9],
                exit_speed: s[10],
                peak_speed: s[11],
                acceleration: s[12],
                acceleration_time: s[13],
                cruise_time: s[14],
                acceleration_distance: s[15],
            }),
        },
    }
}

fn append(output: &mut Vec<f64>, c: &DetailSeek, p: &DetailPlayer, stock: &DetailPlayback) {
    let m = stock.material();
    let hit = c.contact().expect("shank event must remain observable");
    output.extend([c.time(), p.target()]);
    output.extend(c.position());
    output.extend([
        c.index() as f64,
        m.revision() as f64,
        m.removed(),
        f64::from(c.paused()),
        f64::from(p.playing()),
        f64::from(c.acknowledged()),
        f64::from(hit.collision),
        hit.fraction,
        hit.gap,
    ]);
    output.extend_from_slice(m.heights());
}

pub fn replay(v: &[f64]) -> Vec<f64> {
    assert_eq!(v.len(), INPUT);
    assert!(v.iter().all(|n| n.is_finite()));
    let duration = v[0];
    let size = v[1..4].try_into().unwrap();
    let stage = Stage {
        section_width: v[4],
        parallel_step: Some(1.),
        band: Band::None,
    };
    let shank = Shank {
        flute: v[5],
        reach: v[6],
        radius: v[7],
    };
    let (_, mut stock) = RegionInspector::new_stock(size, stage, 0.5, "", Quality::Detail).unwrap();
    assert_eq!(stock.grid().cells, [288, 288]);
    let (spans, ticks) = v[10..].split_at(30 * 16);
    let motion: Vec<_> = spans.chunks_exact(16).map(span).collect();
    let mut cursor = DetailSeek::new(v[9], [motion[0], motion[1]], 0., v[4] / 2., shank, v[8])
        .unwrap()
        .with_linear_feeds(&motion[2..])
        .unwrap();
    let mut player = DetailPlayer::default();
    let mut out = Vec::with_capacity(4 * (14 + stock.material().heights().len()));
    // End seeks to the first stop. A subsequent resume must be explicit.
    assert!(!cursor.seek(&mut stock, duration).unwrap());
    assert!(cursor.paused());
    player.pause(&cursor);
    append(&mut out, &cursor, &player, &stock);
    player.resume_contact(&mut cursor).unwrap();
    append(&mut out, &cursor, &player, &stock);
    for &timestamp in ticks {
        player
            .frame(&mut cursor, &mut stock, duration, timestamp, 1.)
            .unwrap();
        append(&mut out, &cursor, &player, &stock);
    }
    assert!(cursor.paused() && !player.playing() && !cursor.acknowledged());
    out
}
