//! Interactive Windows inspector of the measured XYZ fixture.
//! The host has no persistence, file pickers, NC or machine services.
//! Run with --features inspector-time only, in an isolated test directory.
#[cfg(target_os = "windows")]
mod command_support;

#[cfg(target_os = "windows")]
mod desktop {
    use super::command_support::{fonts, CommandProbe};
    use egui::{vec2, ViewportBuilder, ViewportCommand};
    use std::{
        collections::HashSet,
        env, fs,
        path::PathBuf,
        time::{Duration, Instant},
    };

    struct Window {
        probe: CommandProbe,
        out: PathBuf,
        captured: HashSet<&'static str>,
        opened: Instant,
        initial_only: bool,
    }
    impl eframe::App for Window {
        fn ui(&mut self, ui: &mut egui::Ui, _: &mut eframe::Frame) {
            self.probe.ui(ui);
            let ctx = ui.ctx();
            // Bound the lifetime of this test-only window. No customer data.
            if self.opened.elapsed() > Duration::from_secs(if self.initial_only { 12 } else { 240 })
            {
                ctx.send_viewport_cmd(ViewportCommand::Close);
                return;
            }
            ctx.request_repaint_after(Duration::from_secs(2));
            let key = match self.probe.state().as_str() {
                "4|2|None|idle" => "initial",
                "6.5|2|Some(1)|idle" => "tab",
                "6.5|2|None|ok" => "calculated",
                "added|ready" => "added",
                _ => return,
            };
            if !self.captured.insert(key) {
                return;
            }
            println!(
                "frame {key} {:?} pixels per point {} native {:?}",
                ctx.content_rect(),
                ctx.pixels_per_point(),
                ctx.native_pixels_per_point()
            );
            fs::write(self.out.join(format!("{key}.lines")), self.probe.guides())
                .expect("record geometry");
            if key == "calculated" {
                fs::write(self.out.join("preview.bin"), self.probe.output())
                    .expect("write test transfer");
            }
            if key == "added" {
                let item = self.probe.added().expect("confirmed operation");
                fs::write(self.out.join("committed.bin"), &item.document)
                    .expect("write test snapshot");
                if let Some(path) = item.drawing.as_ref() {
                    fs::write(
                        self.out.join("retained.bin"),
                        super::command_support::face::transfer(path).expect("preview transfer"),
                    )
                    .expect("write retained preview");
                }
                println!(
                    "selection {:?}, included {}, next {}, time {:?}",
                    item.selected_id,
                    item.included,
                    item.next_id,
                    self.probe.status()
                );
            }
            let output = self.out.join(format!("{key}.png"));
            let close = self.initial_only.then(|| ctx.clone());
            ctx.request_screenshot(move |frame| {
                let data: Vec<u8> = frame
                    .pixels()
                    .iter()
                    .flat_map(|p| p.to_srgba_unmultiplied())
                    .collect();
                image::save_buffer(
                    output,
                    &data,
                    frame.width() as u32,
                    frame.height() as u32,
                    image::ColorType::Rgba8,
                )
                .expect("write app-only capture");
                println!("captured {key}: {:?}", frame.resolution());
                if let Some(ctx) = close {
                    ctx.send_viewport_cmd(ViewportCommand::Close);
                    ctx.request_repaint();
                }
            });
        }
    }

    pub fn run() -> Result<(), Box<dyn std::error::Error>> {
        if cfg!(feature = "inspector-save") {
            return Err("Use inspector-time only. No desktop file service in this probe.".into());
        }
        let (mode, w, h, touch) = match env::args().nth(1).as_deref() {
            Some("classic") => ("classic", 1440., 900., false),
            Some("landscape") => ("landscape", 1024., 768., true),
            Some("portrait") => ("portrait", 768., 1024., true),
            _ => return Err("expected classic, landscape or portrait".into()),
        };
        let root = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../artifacts/131");
        let input = root.join("status");
        let request = fs::read(input.join(format!("{mode}.request")))?;
        let view = fs::read(input.join(format!("{mode}.view")))?;
        let doc = fs::read(root.join(format!("project-oracle/sample/{mode}-before.ofcam")))?;
        let mut probe = CommandProbe::new(touch, request);
        probe.set_project(&doc)?;
        let font =
            PathBuf::from(env::var_os("WINDIR").ok_or("Windows fonts unavailable")?).join("Fonts");
        let normal = fs::read(font.join("segoeui.ttf"))?;
        let bold = fs::read(font.join("segoeuib.ttf"))?;
        let labels = fs::read(font.join("arialbd.ttf"))?;
        let semibold = fs::read(font.join("seguisb.ttf"))?;
        let frame_only = env::args().nth(2).as_deref() == Some("--workspace");
        let initial_only = frame_only || env::args().nth(2).as_deref() == Some("--initial");
        let out = root
            .join(if frame_only {
                "windows-workspace"
            } else if initial_only {
                "windows-initial"
            } else {
                "windows-live"
            })
            .join(mode);
        fs::create_dir_all(out.parent().unwrap())?;
        fs::create_dir(&out)?;
        let title = format!("Oficina CAM 131 | Bancada XYZ | {mode}");
        let options = eframe::NativeOptions {
            viewport: ViewportBuilder::default()
                .with_title(&title)
                .with_app_id("oficina.cam.131.test")
                .with_drag_and_drop(false)
                .with_inner_size(vec2(w, h))
                .with_active(false)
                .with_resizable(false),
            renderer: eframe::Renderer::Wgpu,
            persist_window: false,
            centered: true,
            ..Default::default()
        };
        eframe::run_native(
            &title,
            options,
            Box::new(move |cc| {
                fonts(&cc.egui_ctx, normal, bold, Some(labels), Some(semibold));
                let render = cc.wgpu_render_state.as_ref().ok_or("missing wgpu state")?;
                println!("backend {:?}", render.adapter.get_info().backend);
                probe.attach(&cc.egui_ctx, render.clone(), &view)?;
                Ok(Box::new(Window {
                    probe,
                    out,
                    captured: HashSet::new(),
                    opened: Instant::now(),
                    initial_only,
                }))
            }),
        )?;
        Ok(())
    }
}
#[cfg(target_os = "windows")]
fn main() -> Result<(), Box<dyn std::error::Error>> {
    desktop::run()
}
#[cfg(not(target_os = "windows"))]
fn main() {
    eprintln!("Windows-only inspector");
}
