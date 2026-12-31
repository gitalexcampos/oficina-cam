//! Standalone test adapter. rustc includes just the module under comparison.
#[path = "../src/editor/gestures.rs"]
mod gestures;

use gestures::{
    anchored_view, move_view_drag, within_tap, Drag, DragMode, Gesture, Pointer, Projection, Rect,
    View,
};

type Args = [f64; 17];
type ResultFields = [f64; 8];

fn evaluate(kind: u32, a: Args) -> ResultFields {
    let mut out = [0.0; 8];
    if kind == 2 {
        let p = anchored_view(
            Projection {
                zoom: a[0],
                pan_x: a[1],
                pan_y: a[2],
            },
            Gesture {
                x: a[3],
                y: a[4],
                dx: a[5],
                dy: a[6],
                ratio: a[7],
            },
            Rect {
                left: a[8],
                top: a[9],
                width: a[10],
                height: a[11],
            },
            [a[12], a[13]],
            [a[14], a[15]],
            a[16],
        );
        out[..3].copy_from_slice(&[p.zoom, p.pan_x, p.pan_y]);
        return out;
    }
    let pointer_type = match a[0] as u8 {
        0 => "mouse",
        1 => "pen",
        2 => "touch",
        3 => "",
        _ => unreachable!(),
    };
    let event = Pointer {
        pointer_type,
        client_x: a[1],
        client_y: a[2],
    };
    let start = [a[3], a[4]];
    let bit = |v: bool| if v { 1.0 } else { 0.0 };
    if kind == 0 {
        out[0] = bit(within_tap(start, event));
        return out;
    }
    assert_eq!(kind, 1);
    let mut drag = Drag {
        mode: if a[5] == 1.0 {
            DragMode::Pan
        } else {
            DragMode::Rotate
        },
        x: a[6],
        y: a[7],
        moved: a[8] == 1.0,
    };
    let view = View {
        yaw: a[9],
        pitch: a[10],
        pan_x: a[11],
        pan_y: a[12],
    };
    let next = move_view_drag(&mut drag, start, event, view, a[13] == 1.0);
    let v = next.unwrap_or(view);
    [
        bit(next.is_some()),
        drag.x,
        drag.y,
        bit(drag.moved),
        v.yaw,
        v.pitch,
        v.pan_x,
        v.pan_y,
    ]
}

#[cfg(not(target_arch = "wasm32"))]
fn main() {
    use std::io::{self, BufRead, Write};
    let mut output = io::BufWriter::new(io::stdout().lock());
    for line in io::stdin().lock().lines() {
        let line = line.unwrap();
        let mut fields = line.split_ascii_whitespace();
        let kind = fields.next().unwrap().parse().unwrap();
        let mut args = [0.0; 17];
        for (i, word) in fields.enumerate() {
            args[i] = f64::from_bits(u64::from_str_radix(word, 16).unwrap());
        }
        for value in evaluate(kind, args) {
            write!(output, "{:016x}", value.to_bits()).unwrap();
        }
        writeln!(output).unwrap();
    }
}

// The test instance exchanges scalars without an allocator or raw memory access.
#[cfg(target_arch = "wasm32")]
mod wasm {
    use super::{evaluate, Args, ResultFields};
    use std::cell::RefCell;
    thread_local! {
        static ARGS: RefCell<Args> = const { RefCell::new([0.0; 17]) };
        static OUT: RefCell<ResultFields> = const { RefCell::new([0.0; 8]) };
    }

    #[no_mangle]
    pub extern "C" fn put(i: usize, value: f64) {
        ARGS.with_borrow_mut(|a| a[i] = value);
    }

    #[no_mangle]
    pub extern "C" fn compute(kind: u32) {
        let args = ARGS.with_borrow(|a| *a);
        OUT.set(evaluate(kind, args));
    }

    #[no_mangle]
    pub extern "C" fn get(i: usize) -> f64 {
        OUT.with_borrow(|out| out[i])
    }
}
