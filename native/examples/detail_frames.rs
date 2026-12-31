//! Stream one frame of metadata and exact IEEE-754 heights per fixture step.
#![forbid(unsafe_code)]
mod detail_support;
use detail_support::Probe;
use std::io::{self, Read, Write};

fn main() -> io::Result<()> {
    let mut input = Vec::new();
    io::stdin().read_to_end(&mut input)?;
    assert_eq!(input.len() % 8, 0);
    let values: Vec<_> = input
        .chunks_exact(8)
        .map(|b| f64::from_le_bytes(b.try_into().unwrap()))
        .collect();
    let (header, commands) = values[1..].split_at(values[0] as usize);
    let mut probe = Probe::new(header);
    let mut out = io::stdout().lock();
    let mut bytes = Vec::new();
    let mut emit = |p: &Probe| -> io::Result<()> {
        bytes.clear();
        for v in p.meta.iter().chain(p.stock.material().heights()) {
            bytes.extend_from_slice(&v.to_le_bytes());
        }
        out.write_all(&bytes)
    };
    emit(&probe)?;
    assert_eq!(commands.len() % 8, 0);
    for cmd in commands.chunks_exact(8) {
        probe.apply(cmd);
        emit(&probe)?;
    }
    Ok(())
}
