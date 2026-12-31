//! Projected viewport guides in paint order. The model is drawn between
//! the grid and the stock. Paths are drawn after both sets of strokes.
use egui::{pos2, Color32, Painter, Pos2, Stroke};
use oficina_parity::render::guides::{Frame, Line, Stock};

pub struct Segment {
    pub points: [[f64; 2]; 2],
    pub rgba: [u8; 4],
    pub dash: Option<[f32; 2]>,
}

impl Segment {
    fn new(frame: &Frame, line: Line, rgba: [u8; 4], dash: Option<[f32; 2]>) -> Self {
        let points = line.map(|p| {
            let [x, y, _] = frame.project(p);
            [x, y]
        });
        Self { points, rgba, dash }
    }

    pub fn paint(&self, painter: &Painter, origin: Pos2) {
        let [r, g, b, a] = self.rgba;
        let stroke = Stroke::new(1., Color32::from_rgba_unmultiplied(r, g, b, a));
        let [from, to] = self
            .points
            .map(|[x, y]| pos2(origin.x + x as f32, origin.y + y as f32));
        if let Some([visible, gap]) = self.dash {
            // Each block edge starts a new path at phase zero.
            let dir = to - from;
            let length = dir.length();
            if length <= 0.
                || !length.is_finite()
                || visible <= 0.
                || gap < 0.
                || length > 1_000_000.
            {
                return;
            }
            let unit = dir / length;
            let mut start = 0.;
            while start < length {
                let end = (start + visible).min(length);
                painter.line_segment([from + unit * start, from + unit * end], stroke);
                start += visible + gap;
            }
        } else {
            painter.line_segment([from, to], stroke);
        }
    }
}

pub struct Guides {
    pub grid: [Segment; 42],
    pub edges: [Segment; 12],
}

impl Guides {
    pub fn xyz(stock: &Stock, frame: &Frame) -> Self {
        Self::region(stock, frame, None)
    }

    pub(super) fn region(stock: &Stock, frame: &Frame, bounds: Option<[f64; 4]>) -> Self {
        let grid = stock
            .grid()
            .map(|line| Segment::new(frame, line, [0x34, 0x45, 0x4a, 0x55], None));
        let lines = stock.edges(bounds);
        let edges = std::array::from_fn(|i| {
            let alpha = if i % 3 == 2 { 0x45 } else { 0x65 };
            Segment::new(frame, lines[i], [0xa3, 0xb8, 0xac, alpha], Some([4., 5.]))
        });
        Self { grid, edges }
    }
}
