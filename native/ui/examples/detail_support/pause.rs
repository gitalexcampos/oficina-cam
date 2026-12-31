//! Boundary of the isolated replay. Only a stationary dwell above the stock,
//! then a linear ball plunge and one feed. Inputs contain the complete
//! proposed movements, never the observed hit, truncated coordinates or time.
//! No fixture/holder/rotary monitoring, acknowledgement, export or machine IO.
use oficina_parity::cam::{
    region_playback::{Cut, DetailPlayback, Profile},
    segment_clock::{Motion, SegmentClock},
    shank_contact::{shank_contact, Shank},
};

/// Returns the first hit as [fraction, gap, time, X, Y, Z].
pub(super) fn until_hit(
    stock: &mut DetailPlayback,
    top: f64,
    radius: f64,
    values: &[f64],
) -> [f64; 6] {
    let [flute, reach, r, margin, mut time, x, y, z, ref motions @ ..] = *values else {
        panic!("missing assembly")
    };
    assert_eq!(motions.len(), 32);
    let shank = Shank {
        flute,
        reach,
        radius: r,
    };
    let mut from = [x, y, z];
    assert!(z > top + margin);
    for s in motions.chunks_exact(16) {
        let [x, y, z, u, v, w, start, end, length, entry_speed, exit_speed, peak_speed, acceleration, acceleration_time, cruise_time, acceleration_distance] =
            *s
        else {
            unreachable!()
        };
        assert_eq!([x, y, z], from);
        assert_eq!(start, time);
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
        let mut cut = Cut {
            from,
            to: [u, v, w],
            radius,
            profile: Profile::Ball,
        };
        let hit = shank_contact(stock, top, cut, shank, margin)
            .unwrap()
            .filter(|c| c.collision);
        if let Some(contact) = hit {
            time = clock.contact_time(time, end, contact.fraction).unwrap();
            cut.to = std::array::from_fn(|i| from[i] + (cut.to[i] - from[i]) * contact.fraction);
        } else {
            time = end;
        }
        if time > start {
            stock.cut(cut).unwrap();
        }
        from = cut.to;
        if let Some(c) = hit {
            return [c.fraction, c.gap, time, from[0], from[1], from[2]];
        }
    }
    panic!("the recorded pause was not reproduced");
}
