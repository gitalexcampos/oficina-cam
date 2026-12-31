//! Pure camera decisions from src/ui/touch-gestures.js:126–133,154–167.
//! Pointer capture, frame scheduling and selection stay with the caller.

#[derive(Debug, Clone, Copy)]
pub struct Pointer<'a> {
    pub pointer_type: &'a str,
    pub client_x: f64,
    pub client_y: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DragMode {
    Pan,
    Rotate,
}

#[derive(Debug, Clone, Copy)]
pub struct Drag {
    pub mode: DragMode,
    pub x: f64,
    pub y: f64,
    pub moved: bool,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct View {
    pub yaw: f64,
    pub pitch: f64,
    pub pan_x: f64,
    pub pan_y: f64,
}

pub fn within_tap(start: [f64; 2], event: Pointer<'_>) -> bool {
    let threshold = if event.pointer_type == "touch" {
        9.0
    } else {
        5.0
    };
    let x = (event.client_x - start[0]).abs();
    let y = (event.client_y - start[1]).abs();
    // Match the two-argument Math.hypot scaling at the strict boundary.
    // A squared-distance comparison can round differently for diagonal moves.
    let scale = x.max(y);
    if scale == 0.0 {
        return x == 0.0 && y == 0.0;
    }
    let a = x / scale;
    let b = y / scale;
    (a * a + b * b).sqrt() * scale < threshold
}

/// None corresponds to returning the original JS object without moving the cursor.
pub fn move_view_drag(
    drag: &mut Drag,
    start: [f64; 2],
    event: Pointer<'_>,
    view: View,
    picking_zero: bool,
) -> Option<View> {
    let dx = event.client_x - drag.x;
    let dy = event.client_y - drag.y;
    if !within_tap(start, event) {
        drag.moved = true;
    }
    if (picking_zero || event.pointer_type == "touch") && !drag.moved {
        return None;
    }
    drag.x = event.client_x;
    drag.y = event.client_y;
    use std::f64::consts::FRAC_PI_2;
    Some(match drag.mode {
        DragMode::Pan => View {
            pan_x: view.pan_x + dx,
            pan_y: view.pan_y + dy,
            ..view
        },
        DragMode::Rotate => View {
            yaw: view.yaw + dx * 0.006,
            pitch: (view.pitch + dy * 0.006).clamp(-FRAC_PI_2, FRAC_PI_2),
            ..view
        },
    })
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Projection {
    pub zoom: f64,
    pub pan_x: f64,
    pub pan_y: f64,
}

#[derive(Debug, Clone, Copy)]
pub struct Gesture {
    pub x: f64,
    pub y: f64,
    pub dx: f64,
    pub dy: f64,
    pub ratio: f64,
}

#[derive(Debug, Clone, Copy)]
pub struct Rect {
    pub left: f64,
    pub top: f64,
    pub width: f64,
    pub height: f64,
}

/// Scale is [1, 1] for CSS pixels. The vertical offset follows the projection scale.
pub fn anchored_view(
    view: Projection,
    gesture: Gesture,
    rect: Rect,
    limits: [f64; 2],
    scale: [f64; 2],
    offset_y: f64,
) -> Projection {
    let [min, max] = limits;
    let requested = view.zoom * gesture.ratio;
    let zoom = if requested.is_nan() || min.is_nan() || max.is_nan() {
        f64::NAN
    } else {
        min.max(max.min(requested))
    };
    let k = zoom / view.zoom;
    let u = (gesture.x - rect.left - rect.width / 2.0) * scale[0];
    let v = (gesture.y - rect.top - rect.height / 2.0) * scale[1] - offset_y;
    Projection {
        zoom,
        pan_x: u - (u - gesture.dx * scale[0] - view.pan_x) * k,
        pan_y: v - (v - gesture.dy * scale[1] - view.pan_y) * k,
    }
}
