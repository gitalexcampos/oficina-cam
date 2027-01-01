// Materialize language and field tables from the shared sources for both targets.
use std::{env, path::PathBuf, process::Command};

fn main() {
    let script = "src/editor/preferences/catalog.mjs";
    for path in [
        script,
        "../src/i18n",
        "../src/ui/unit-fields.js",
        "../src/ui/unit-controls.js",
        "../src/cam/rotary/rotary-trace-plan.js",
        "../src/postprocessors/post-processors.js",
    ] {
        println!("cargo:rerun-if-changed={path}");
    }
    let output = PathBuf::from(env::var_os("OUT_DIR").unwrap()).join("catalog.rs");
    let status = Command::new("node")
        .arg(script)
        .arg(output)
        .status()
        .expect("Node.js is required to read the Oficina CAM catalogs");
    assert!(
        status.success(),
        "could not extract the Oficina CAM catalogs"
    );
}
