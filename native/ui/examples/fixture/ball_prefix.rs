//! Input layout shared by the viewport and selector probes. Complete
//! G54 XYZ segment profiles only. No sampled poses or contact positions.
use oficina_parity::cam::{
    detail_seek::Span,
    segment_clock::{Motion, SegmentClock},
    shank_contact::Shank,
};

pub(super) struct Prefix {
    pub dwell: f64,
    pub spans: [Span; 2],
    pub shank: Shank,
    pub margin: f64,
}
pub(super) fn decode(values: &[f64]) -> Prefix {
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
    Prefix {
        dwell,
        spans,
        shank,
        margin,
    }
}
