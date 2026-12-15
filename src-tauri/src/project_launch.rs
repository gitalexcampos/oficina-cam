use std::{path::{Path, PathBuf}, sync::Mutex};

#[derive(Default)]
pub struct ProjectLaunches(Mutex<Vec<PathBuf>>);

impl ProjectLaunches {
    pub fn extend(&self, paths: impl IntoIterator<Item = PathBuf>) -> bool {
        let mut pending = self.0.lock().unwrap_or_else(|error| error.into_inner());
        let mut added = false;
        for path in paths {
            if !pending.contains(&path) {
                pending.push(path);
                added = true;
            }
        }
        added
    }

    pub fn take(&self) -> Vec<PathBuf> {
        std::mem::take(&mut *self.0.lock().unwrap_or_else(|error| error.into_inner()))
    }
}

pub fn project_argument(path: &Path, cwd: Option<&Path>) -> Option<PathBuf> {
    if !path.extension()?.to_str()?.eq_ignore_ascii_case("ofcam") {
        return None;
    }
    let absolute = if path.is_absolute() { path.to_owned() } else { cwd?.join(path) };
    absolute.is_absolute().then_some(absolute)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn associations_resolve_relative_paths_and_limit_file_type() {
        let cwd = std::env::temp_dir();
        let project = cwd.join("A bç.OFCAM");
        assert_eq!(project_argument(Path::new("A bç.OFCAM"), Some(&cwd)), Some(project.clone()));
        assert_eq!(project_argument(&project, None), Some(project));
        assert_eq!(project_argument(Path::new("draft.json"), Some(&cwd)), None);
        assert_eq!(project_argument(Path::new("draft.ofcam"), None), None);
    }

    #[test]
    fn pending_launches_are_deduplicated_and_drained_in_order() {
        let launches = ProjectLaunches::default();
        let a = PathBuf::from("a.ofcam");
        let b = PathBuf::from("b.ofcam");
        assert!(launches.extend([a.clone(), b.clone(), a.clone()]));
        assert!(!launches.extend([a.clone()]));
        assert_eq!(launches.take(), vec![a, b]);
        assert!(launches.take().is_empty());
    }
}
