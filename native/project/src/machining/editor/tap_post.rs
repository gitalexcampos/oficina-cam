//! Only the post choice used by tapping. The host still owns output, the
//! machine, custom posts and the persistent project. See src/app/app.js.
use super::*;

const INVALID: &str = "INVALID_ARGUMENT";
const POSTS: [(&str, &str); 10] = [
    ("mach3", "Mach3"),
    ("grbl", "GRBL 1.1"),
    ("linuxcnc", "LinuxCNC"),
    ("mach4", "Mach4"),
    ("fluidnc", "FluidNC"),
    ("ddcs31", "DDCS 3.1"),
    ("ddcs41", "DDCS 4.1"),
    ("ddcsexpert", "DDCS Expert"),
    ("estlcam", "Estlcam"),
    ("masso", "MASSO G3"),
];

// Only one source of truth survives opening. A stale inner value cannot
// silently override a post, even if the outer request agrees.
pub(super) fn bind(input: &mut Value, post: &str) -> Result<(), String> {
    fn take(context: &mut Value, post: &str) -> Result<(), String> {
        if !context.is_null() {
            let fields = context.as_object_mut().ok_or(INVALID)?;
            if fields.shift_remove("postProcessor").is_some_and(|v| v != post) {
                return Err(INVALID.into());
            }
        }
        Ok(())
    }
    take(input, post)?;
    for key in ["job", "jobContext"] {
        if let Some(inner) = input.get_mut(key) {
            take(inner, post)?;
        }
    }
    Ok(())
}

fn ordinary_holes(p: &Value) -> bool {
    matches!(
        p["operation"].as_str(),
        Some("drill" | "bore" | "tap" | "thread" | "screwSeat")
    ) && p.get("workbench").is_none_or(|v| v == "xyz")
        && p.get("assemblyIds").is_none()
        && p.get("rotaryAngle").is_none()
        && !super::super::active(&p["rotaryFinish"])
        && !super::super::active(&p["cylinderTrace"])
}

impl Editor {
    pub fn setup_post(&self) -> Option<&str> {
        self.setup.as_ref().map(|s| s.post.as_str())
    }

    pub fn tapping_posts(&self) -> Option<&'static [(&'static str, &'static str)]> {
        let post = self.setup_post()?;
        (self.setting("operation") == Some("tap")
            && self.has_centers()
            && ordinary_holes(self.parameters()?)
            && self.setup_rows().all(|r| ordinary_holes(&r["parameters"]))
            && POSTS.iter().any(|(id, _)| *id == post))
            .then_some(&POSTS)
    }

    pub fn change_tapping_post(&mut self, post: &str) -> Result<(), String> {
        let options = self.tapping_posts().ok_or(INVALID)?;
        if !options.iter().any(|(id, _)| *id == post) {
            return Err(INVALID.into());
        }
        let setup = self.setup.as_mut().ok_or(INVALID)?;
        if setup.post != post {
            self.executor.cancel();
            self.program.tapping_post_changed();
            setup.post = post.to_owned();
        }
        Ok(())
    }
}
