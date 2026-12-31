//! Test-only line adapter for the measured Faceamento field events.
#[path = "../src/editor/diameter.rs"]
pub mod diameter;
#[path = "../src/length.rs"]
pub mod length;

use diameter::DiameterState;
use std::io::{self, BufRead};

fn main() {
    let mut field = DiameterState::default();
    for line in io::stdin().lock().lines() {
        let line = line.unwrap();
        let (event, value) = line.split_once('\t').unwrap_or((&line, ""));
        match event {
            "focus" => {
                field = DiameterState::default();
                field.focus();
            }
            "input" => field.input(value),
            "paste" => field.paste(value),
            "up" => field.arrow_up(),
            "down" => field.arrow_down(),
            "tab" => field.blur(),
            "read" => (),
            _ => panic!("unsupported event"),
        }
        let v = field.validity();
        println!(
            "{}\t{}\t{}\t{}\t{}\t{}\t{}\t{}\t{}\t{}\t{}\t{}\t{}\t{}",
            field.focused(),
            field.input_type(),
            field.raw(),
            field.canonical(),
            field.number(),
            v.valid,
            v.bad_input,
            v.range_underflow,
            v.range_overflow,
            v.step_mismatch,
            v.value_missing,
            v.custom_error,
            field.message_pt_br(),
            field.presentation_pt_br()
        );
    }
}
