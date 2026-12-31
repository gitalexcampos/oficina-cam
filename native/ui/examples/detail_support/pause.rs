//! Boundary of the isolated replay. Only a stationary dwell above the stock,
//! then a linear ball plunge and one feed. Inputs contain the complete
//! proposed movements, never the observed hit, truncated coordinates or time.
//! No fixture/holder/rotary monitoring, acknowledgement, export or machine IO.
use oficina_parity::cam::{
    detail_seek::{DetailSeek, Span},
    region_playback::DetailPlayback,
    segment_clock::{Motion, SegmentClock},
    shank_contact::Shank,
};

/// Returns the first hit as [fraction, gap, time, X, Y, Z].
pub(super) fn until_hit(
    stock: &mut DetailPlayback,
    top: f64,
    radius: f64,
    values: &[f64],
) -> [f64; 6] {
    let mut cursor = decode(top, radius, values);
    cursor.seek(stock, values[8 + 16 + 7]).unwrap();
    paused(&cursor).expect("the recorded pause was not reproduced")
}

pub fn paused(cursor: &DetailSeek) -> Option<[f64; 6]> {
    let hit = cursor.contact().filter(|c| c.collision)?;
    let [x, y, z] = cursor.position();
    Some([hit.fraction, hit.gap, cursor.time(), x, y, z])
}
pub fn decode(top: f64, radius: f64, values: &[f64]) -> DetailSeek {
    let [flute, reach, r, margin, dwell, x, y, z, ref motions @ ..] = *values else {
        panic!("missing assembly")
    };
    assert_eq!(motions.len(), 32);
    let shank = Shank {
        flute,
        reach,
        radius: r,
    };
    let spans: [Span; 2] = std::array::from_fn(|n| {
        let s = &motions[n * 16..(n + 1) * 16];
        let [x, y, z, u, v, w, start, end, length, entry_speed, exit_speed, peak_speed, acceleration, acceleration_time, cruise_time, acceleration_distance] =
            *s
        else {
            unreachable!()
        };
        assert!(length > 0. && end > start);
        let clock = SegmentClock {
            start,
            end,
            motion: Some(Motion {
                length,
                entry_speed,
                exit_speed,
                peak_speed,
                acceleration,
                acceleration_time,
                cruise_time,
                acceleration_distance,
            }),
        };
        Span {
            clock,
            from: [x, y, z],
            to: [u, v, w],
        }
    });
    assert_eq!(spans[0].from, [x, y, z]);
    DetailSeek::new(dwell, spans, top, radius, shank, margin).unwrap()
}
