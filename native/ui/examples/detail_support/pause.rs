//! Boundary of the isolated replay. Only a stationary dwell above the stock,
//! then a linear ball plunge and one feed. Inputs contain the complete
//! proposed movements, never the observed hit, truncated coordinates or time.
//! No fixture/holder/rotary monitoring, acknowledgement, export or machine IO.
#[path = "../fixture/ball_prefix.rs"]
mod ball_prefix;
use oficina_parity::cam::{detail_seek::DetailSeek, region_playback::DetailPlayback};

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
/// The fixture manifest excludes every non-linear segment before this adapter.
pub fn extend(cursor: DetailSeek, feeds: &[f64]) -> DetailSeek {
    assert_eq!(feeds.len(), 28 * 16);
    let spans: Vec<_> = feeds.chunks_exact(16).map(ball_prefix::span).collect();
    cursor
        .with_linear_feeds(&spans)
        .expect("continuous XYZ feeds")
}

pub fn decode(top: f64, radius: f64, values: &[f64]) -> DetailSeek {
    let p = ball_prefix::decode(values);
    DetailSeek::new(p.dwell, p.spans, top, radius, p.shank, p.margin).unwrap()
}
