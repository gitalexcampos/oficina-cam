//! Offline GPU test transport for Windows and browsers.
#![forbid(unsafe_code)]
mod scene_support;
use scene_support::Probe;

#[cfg(not(target_arch = "wasm32"))]
fn main() -> Result<(), String> {
    let probe = pollster::block_on(Probe::new(false))?;
    println!("{}", probe.backend);
    for name in std::env::args().skip(1) {
        let input = std::fs::read(&name).map_err(|e| e.to_string())?;
        let bytes = pollster::block_on(probe.render(&input))?;
        std::fs::write(format!("{name}.rgba"), bytes).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[cfg(target_arch = "wasm32")]
fn main() {}
