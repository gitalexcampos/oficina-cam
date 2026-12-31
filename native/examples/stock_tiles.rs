//! Local fixture adapter, matching the little-endian f64 input of detail_frames.
#![forbid(unsafe_code)]
mod stock_tiles_support;
use std::io::{self, Read, Write};

fn main() -> io::Result<()> {
    let mut input = Vec::new();
    io::stdin().read_to_end(&mut input)?;
    assert_eq!(input.len() % 8, 0);
    let values: Vec<_> = input
        .chunks_exact(8)
        .map(|b| f64::from_le_bytes(b.try_into().unwrap()))
        .collect();
    let bytes = stock_tiles_support::encode(&values);
    io::stdout().lock().write_all(&bytes)
}
