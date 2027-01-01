//! thread-tool.js. The alternate field is a display for a pitch in mm.
//! Only direct TPI input updates the metric value. Blur never does.
use super::*;

pub(super) struct Pitch {
    id: &'static str,
    label: &'static str,
    pub(super) text: String,
}

fn reciprocal(value: Option<f64>) -> Option<f64> {
    let n = 25.4 / value?;
    (n.is_finite() && n > 0.).then_some(n)
}

fn display(pitch: Option<f64>) -> String {
    let Some(tpi) = reciprocal(pitch) else {
        return String::new();
    };
    // Number(value.toPrecision(12)). JS chooses the larger candidate on
    // exact ties. Keep enough decimal digits for any finite binary64 value
    // before taking the first discarded digit, avoiding double rounding.
    let digits = format!("{tpi:.767e}");
    let (mantissa, power) = digits.split_once('e').unwrap();
    let mut n = 0u64;
    for digit in mantissa.bytes().filter(u8::is_ascii_digit).take(13) {
        n = n * 10 + u64::from(digit - b'0');
    }
    let rounded = (n + 5) / 10;
    let exp = power.parse::<i32>().unwrap() - 11;
    let value = format!("{rounded}e{exp}").parse::<f64>().unwrap();
    if !(1e-6..1e21).contains(&value) {
        let text = format!("{value:e}");
        if value >= 1e21 {
            return text.replace('e', "e+");
        }
        return text;
    }
    value.to_string()
}

impl Pitch {
    pub(super) fn new(key: &str, value: Option<f64>) -> Option<Self> {
        let (id, label) = match key {
            "threadPitchMin" => ("threadPitchMin-tpi", "TPI máximo"),
            "threadPitchMax" => ("threadPitchMax-tpi", "TPI mínimo"),
            "threadPitch" => ("threadPitch-tpi", "Fios por polegada · TPI"),
            _ => return None,
        };
        Some(Self {
            id,
            label,
            text: display(value),
        })
    }
}

impl OperationPanel {
    pub(super) fn pitch_controls(
        &mut self,
        i: usize,
        ui: &mut Ui,
        lang: Language,
        label: egui::Id,
    ) -> bool {
        let field = &mut self.fields[i];
        let pitch = field.tpi.as_mut().unwrap();
        let locked = self.editor.locked_size(field.key);
        ui.horizontal(|ui| {
            if locked {
                ui.label(&field.text).labelled_by(label);
                ui.label(lang.text(pitch.label));
                ui.label(&pitch.text);
                return false;
            }
            let metric = ui
                .add(
                    egui::TextEdit::singleline(&mut field.text)
                        .id_salt(field.key)
                        .desired_width(110.),
                )
                .labelled_by(label);
            self.targets.insert(field.key.into(), metric.rect.center());
            if metric.changed() {
                pitch.text = display(field.text.trim().parse().ok());
            }
            let alternate = ui.label(lang.text(pitch.label));
            let tpi = ui
                .add(
                    egui::TextEdit::singleline(&mut pitch.text)
                        .id_salt(pitch.id)
                        .desired_width(110.),
                )
                .labelled_by(alternate.id);
            self.targets.insert(pitch.id.into(), tpi.rect.center());
            if tpi.changed() {
                field.text = reciprocal(pitch.text.trim().parse().ok())
                    .map(|mm| mm.to_string())
                    .unwrap_or_default();
            }
            if tpi.lost_focus() {
                pitch.text = display(field.text.trim().parse().ok());
            }
            metric.changed() || tpi.changed()
        })
        .inner
    }
}

#[cfg(test)]
#[test]
fn display_uses_the_reference_precision() {
    let values = [
        1.,
        1.25,
        25.4 / 28.,
        25.4 / 19.175,
        25.4 / 1.000244140625,
        1.49e-20,
        4e8,
        0.,
        -1.,
    ];
    let script = r#"
        const out=process.argv.slice(1).map(pitch=>{
          const value=25.4/Number(pitch);
          return Number.isFinite(value)&&value>0?String(Number(value.toPrecision(12))):'';
        });
        process.stdout.write(JSON.stringify(out));
    "#;
    let reference = std::process::Command::new("node")
        .args(["-e", script])
        .args(values.map(|n: f64| n.to_string()))
        .output()
        .unwrap();
    assert!(reference.status.success());
    let expected = oficina_project_probe::machining::read_input(&reference.stdout).unwrap();
    for (i, n) in values.into_iter().enumerate() {
        assert_eq!(display(Some(n)), expected[i].as_str().unwrap(), "{n}");
    }
}
