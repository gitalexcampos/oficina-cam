//! One local resume fixture. Binary64 little-endian, no project IO.
#![forbid(unsafe_code)]
mod resume_support;
use std::io::{self, Read, Write};

fn main() -> io::Result<()> {
    let mut bytes = vec![0; 8 * resume_support::INPUT];
    io::stdin().read_exact(&mut bytes)?;
    let data: Vec<_> = bytes
        .chunks_exact(8)
        .map(|v| f64::from_le_bytes(v.try_into().unwrap()))
        .collect();
    let mut output = io::BufWriter::new(io::stdout().lock());
    for n in resume_support::replay(&data) {
        output.write_all(&n.to_le_bytes())?;
    }
    output.flush()
}
