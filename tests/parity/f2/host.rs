//! Measure the original F0 layer probe in memory. No file writes in the measured loop.
#![forbid(unsafe_code)]
#[path = "../../../native/ui/examples/scene_support/mod.rs"]
mod scene_support;

use std::{fs, io, time::Instant};

fn main() -> Result<(), String> {
    let read = |name: &str| {
        fs::read(format!("artifacts/131/gpu-command/classic-{name}.in"))
            .map_err(|err| err.to_string())
    };
    let request = read("draft-fragments")?;
    let model = read("preview-model")?;
    let paths = read("preview-paths")?;
    let probe = pollster::block_on(scene_support::Probe::new(false))?;
    assert!(probe.backend.starts_with("Vulkan/") || probe.backend.starts_with("Dx12/"));
    println!("{}", probe.backend);
    // One line per batch. Keep the process alive until the caller has sampled CPU and RSS.
    for command in io::stdin().lines() {
        let (layers, count) = match command.as_deref() {
            Ok("cold") => (false, 1),
            Ok("warm") => (false, 200),
            Ok("first") => (true, 1),
            Ok("frames") => (true, 24),
            _ => return Err("Unexpected F2 batch".into()),
        };
        let mut times = Vec::with_capacity(count);
        let mut output = Vec::new();
        for _ in 0..count {
            let start = Instant::now();
            if layers {
                let a = pollster::block_on(probe.render(&model))?;
                let b = pollster::block_on(probe.render(&paths))?;
                times.push(start.elapsed().as_secs_f64() * 1000.);
                for image in [a, b] {
                    assert_eq!(image.len(), 820 * 683 * 4);
                    assert!(image.chunks_exact(4).any(|v| v[3] != 0));
                }
            } else {
                let next = pollster::block_on(probe.render(&request))?;
                times.push(start.elapsed().as_secs_f64() * 1000.);
                if !output.is_empty() {
                    assert_eq!(next, output);
                }
                output = next;
            }
        }
        let encoded: String = output.iter().map(|v| format!("{v:02x}")).collect();
        println!("{times:?}|{encoded}");
    }
    Ok(())
}
