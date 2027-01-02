//! SVG paths of src/ui/workspace.js, src/app/web-version.js and index.html, copied by script.
//! The test compares each one to the frozen source. Do not redraw an icon here.

/// 32 x 34 viewBox of the ribbon commands.
#[rustfmt::skip]
pub const COMMANDS: &[(&str, &str)] = &[
    ("open", "M3 10h10l3 4h13l-4 15H3z M3 22V6h11l4 4h9v4"),
    ("save", "M5 3h20l4 4v24H3V3z M9 3v9h14V3 M8 31V19h16v12 M19 5v5"),
    ("file", "M5 3h10l6 6v20H5z M15 3v7h6 M9 17h8 M9 22h8"),
    ("setup", "M16 3 29 10v14L16 31 3 24V10z M3 10l13 7 13-7 M16 17v14"),
    ("tool", "M12 3h8v15l-4 12-4-12z M12 10h8 M12 17h8"),
    ("face", "M3 22 16 29 29 22 16 15z M6 15 16 20 26 15 M6 10 16 15 26 10 M16 2v7"),
    ("trace", "M13 2h6v9l-3 5-3-5z M4 26c5 0 5-7 10-7s5 7 10 7h4 M4 30h24"),
    ("profile", "M4 9c0-3 24-3 24 0s-24 3-24 0 M4 16c0-3 24-3 24 0s-24 3-24 0 M4 23c0-3 24-3 24 0s-24 3-24 0 M8 24.7v5h5v-4.5 M19 25.2v4.5h5v-5"),
    ("chamfer", "M3 28V15h12l6 6v7H3 M16 3h12v5l-6 6-6-6z M13 12l11 11"),
    ("adaptive3d", "M4 24c0 4 24 4 24 0s-24-4-24 0 M7 17c0 3 18 3 18 0s-18-3-18 0 M10 10c0 2 12 2 12 0s-12-2-12 0 M16 3v5 M10 10v7 M7 17v7 M22 10v7 M25 17v7"),
    ("parallel", "M3 22q6-18 12-3t14-8 M3 28q6-18 12-3t14-8 M3 16q6-18 12-3t14-8"),
    ("zContour", "M16 4a12 4 0 1 1 0 8a12 4 0 1 1 0-8z M16 14a8 3 0 1 1 0 6a8 3 0 1 1 0-6z M16 23a4 2 0 1 1 0 4a4 2 0 1 1 0-4z"),
    ("scallop", "M3 25q13-25 26 0 M7 25q9-17 18 0 M11 25q5-9 10 0"),
    ("bore", "M7 2h8v19H7z M7 10h8 M7 16l7-6 M9 21l6-5 M4.5 17.8C-2 21 5 25 16 25s14-2.4 14-5-5-4.7-12-5 M2 20v6c0 7 28 7 28 0v-6 M19 5q7 0 8 7 M22 10l5 2 2-5"),
    ("screwSeat", "M2 9h7l4 7v12H2z M30 9h-7l-4 7v12h11z M16 3v5m0 3v3m0 3v3m0 3v5 M10 4h12"),
    ("tap", "M12 2h8v11l2 2v11l-4 4h-4l-4-4V15l2-2z M10 18l12-3m-12 7l12-3m-12 7l12-3m-10 6l9-2 M16 3v8"),
    ("export", "M5 4h13l7 7v18H5z M18 4v8h7 M10 21h12 M17 16l5 5-5 5"),
    ("play", "M10 5 27 17 10 29z"),
    ("calc", "M5 3h22v28H5z M9 8h14 M10 15h3 M19 15h3 M10 21h3 M19 21h3"),
    ("fourAxis", "M8 9h16c6 0 6 15 0 15H8c-6 0-6-15 0-15 M8 9c6 0 6 15 0 15 M1 16.5h4m3 0h4m3 0h4m3 0h4m3 0h2 M17 4c8 2 9 24 0 26m0-5v5l5 1"),
    ("machineA", "M3 25H29V30H3Z M4 25V7H10V25M10 11H14V21H10M14 13H24V19H14M28 25V10L24 16 28 21M16 8C21 4 24 8 22 11M19 9L22 11 25 8"),
    ("eye", "M2 17q14-19 28 0-14 19-28 0z M21 17a5 5 0 1 1-10 0 5 5 0 1 1 10 0"),
];

/// flatFinishIcon. Plane, contour passes, cutter and finished floor.
#[rustfmt::skip]
pub const FLAT_FINISH: [&str; 4] = [
    "M2 16 16 9 30 16 16 23z M2 16v6l14 7 14-7v-6 M16 23v6",
    "M6 16 16 11 26 16 16 21z M10 16 16 13 22 16 16 19z M14 16h4",
    "M23 2v11h5V2 M23 8h5 M24 11l3-3",
    "M22 14h7",
];

/// 24 x 24, filled.
#[rustfmt::skip]
pub const GITHUB: &str = "M12 .8a11.2 11.2 0 0 0-3.54 21.82c.56.1.77-.24.77-.54v-2.1c-3.14.68-3.8-1.33-3.8-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.03-.7.08-.69.08-.69 1.14.08 1.74 1.17 1.74 1.17 1.02 1.75 2.68 1.24 3.33.95.1-.74.4-1.24.73-1.53-2.5-.28-5.13-1.25-5.13-5.57 0-1.23.44-2.24 1.16-3.03-.12-.29-.5-1.43.11-2.97 0 0 .95-.3 3.08 1.16A10.6 10.6 0 0 1 12 6.1c.95 0 1.9.13 2.8.38 2.14-1.45 3.08-1.16 3.08-1.16.62 1.54.23 2.68.12 2.97.72.79 1.15 1.8 1.15 3.03 0 4.33-2.63 5.28-5.14 5.56.4.35.76 1.04.76 2.1v3.1c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8Z";

/// 24 x 24, stroke 1.7.
#[rustfmt::skip]
pub const EBOOK: [&str; 2] = [
    "M5 19V5a2 2 0 0 1 2-2h12v14H7a2 2 0 0 0 0 4h12M18 17v4",
    "M10 3v8l2.5-2 2.5 2V3",
];

/// 24 x 24, stroke 1.7, drawn one unit higher. The hub is a 3.2 circle at the centre.
#[rustfmt::skip]
pub const GEAR: &str = "M9.5 3h5l.6 2.4 2 .9 2.2-.7 2.5 4.3-1.7 1.8v2.4l1.7 1.8-2.5 4.3-2.3-.7-2 .9-.5 2.4h-5l-.6-2.4-2-.9-2.2.7-2.5-4.3 1.7-1.8v-2.4L2.2 9.9 4.7 5.6l2.3.7 2-.9z";

/// 16 x 16, stroke 2.
#[rustfmt::skip]
pub const CHEVRON: &str = "m3 6 5 5 5-5";

/// 42 x 38, stroke 1.7.
#[rustfmt::skip]
pub const MODE_XYZ: &str = "M6 15 21 8 36 15 21 22 6 15V28L21 35 36 28V15M21 22V35M21 2V13M17 9 21 13 25 9";

/// 42 x 38, stroke 1.7.
#[rustfmt::skip]
pub const MODE_INDEXED: &str = "M4 13 12 8H35L27 13H4V28H27V13M27 28 35 23V8M1 21H13M18 21H24M30 18H40M22 3C29 4 34 12 33 18M29 15 33 19 37 14";

/// 42 x 38, stroke 1.7.
#[rustfmt::skip]
pub const MODE_CONTINUOUS: &str = "M10 10H32C41 10 41 29 32 29H10C1 29 1 10 10 10C19 10 19 29 10 29M1 20H8M12 20H21M25 20H41M21 4C33 8 33 31 21 35M22 29 20 35 26 36";

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn icons_match_the_frozen_sources() {
        let sources = [
            include_str!("../../../../src/ui/workspace.js"),
            include_str!("../../../../src/app/web-version.js"),
            include_str!("../../../../src/index.html"),
        ];
        let singles = [
            GITHUB,
            GEAR,
            CHEVRON,
            MODE_XYZ,
            MODE_INDEXED,
            MODE_CONTINUOUS,
        ];
        let commands = COMMANDS.iter().map(|(_, path)| *path);
        for path in commands.chain(FLAT_FINISH).chain(EBOOK).chain(singles) {
            assert!(sources.iter().any(|s| s.contains(path)), "{path}");
        }
    }
}
