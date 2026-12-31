//! In-memory comparison only. No file or machine access.
#![forbid(unsafe_code)]
mod origin_contract;
use std::io::{self, Read, Write};

fn main() -> io::Result<()> {
    let mut input = Vec::new();
    io::stdin().read_to_end(&mut input)?;
    io::stdout().write_all(&origin_contract::compare(&input))
}
