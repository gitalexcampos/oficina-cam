use egui::{Color32, ColorImage};

// src/ui/workspace.css .cad-app .viewport, radial-gradient ellipse at
// center, farthest-corner, #303336 to #242628 at 85%.
pub fn gradient([w, h]: [u32; 2]) -> ColorImage {
    let mut pixels = Vec::with_capacity((w * h) as usize);
    for y in 0..h {
        for x in 0..w {
            let u = (2. * x as f64 + 1.) / w as f64 - 1.;
            let v = (2. * y as f64 + 1.) / h as f64 - 1.;
            let t = (u.hypot(v) / (std::f64::consts::SQRT_2 * 0.85)).min(1.);
            let channel = |a: f64, b: f64| (a + (b - a) * t).round() as u8;
            pixels.push(Color32::from_rgb(
                channel(48., 36.),
                channel(51., 38.),
                channel(54., 40.),
            ));
        }
    }
    ColorImage::new([w as usize, h as usize], pixels)
}
