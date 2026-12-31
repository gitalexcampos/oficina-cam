//! Local border boxes for the settled pt-BR metric timeline, at CSS scale 1.
//! Qualified on Windows/Edge, viewport widths 820, 708 and 452 px. The latter
//! is a viewport inside a 768 px page: the page's <=600 px media rule does
//! not apply. Other fonts, locales and compact pages need separate evidence.
//! Position in the viewport belongs to simulation-timeline.js, not this layer.
use egui::{pos2, vec2, Rect, Vec2};
use oficina_parity::editor::detail_readout::DetailReadout;

#[derive(Clone, Copy, Debug)]
pub struct Layout {
    pub panel: Rect,
    pub handle: Rect,
    /// Return the panel to the bottom of the viewport.
    pub restore: Rect,
    /// Reset the simulation.
    pub reset: Rect,
    pub play: Rect,
    pub time: Rect,
    pub position: Rect,
    pub volume: Rect,
    pub progress: Rect,
    pub percent: Rect,
}

// CSS text runs round up to a 1/64 px layout unit. The reference fonts have
// 2048 units/em. Only metrics are used here, with no font data loaded at run time.
fn advance(units: u32, px: f32) -> f32 {
    (units as f32 * px / 32.).ceil() / 64.
}

// Segoe UI Semibold (seguisb.ttf) hmtx advances for the variable play caption
// at 10 px and "Simulação" at 11 px. Symbols use Segoe UI Symbol.
fn semibold(c: char) -> u32 {
    match c {
        '▶' => 1764,
        '↻' => 1739,
        ' ' => 563,
        'C' => 1272,
        'S' => 1115,
        'R' => 1275,
        'i' | 'l' => 535,
        'm' => 1814,
        'u' | 'n' => 1195,
        'a' | 'ã' => 1069,
        'r' => 758,
        'o' => 1223,
        's' => 883,
        'ç' => 963,
        't' => 740,
        'e' => 1088,
        'p' | 'd' => 1234,
        'z' => 951,
        _ => unreachable!("unsupported pt-BR timeline caption"),
    }
}

// Additional lines below the grip. No lines means that the caption fits beside it.
pub(super) fn title_lines(width: f32, tablet: bool) -> Vec<&'static str> {
    // workspace.css:101,136 and tablet.css:23. The 16 px grip sets the first
    // line to 21 px; following Segoe UI 11 px lines are 15 px. Only tablet
    // allows the word itself to split when a fresh line cannot contain it.
    let available = width - 2. * 4.;
    let prefix = advance(1543, 16.) + 4. + advance(semibold(' '), 11.);
    let word = "Simulação";
    if prefix + advance(word.chars().map(semibold).sum(), 11.) <= available {
        return vec![];
    }
    let mut lines=Vec::new();
    let mut start=0;
    let mut line=0;
    for (i,c) in word.char_indices(){
        let glyph=semibold(c);
        if tablet && line!=0 && advance(line+glyph,11.)>available{
            lines.push(&word[start..i]);
            start=i;
            line=0;
        }
        line+=glyph;
    }
    lines.push(&word[start..]);
    lines
}

#[test]
fn heading_wrap_in_edge() {
    for width in [30.125,32.125] {
        assert_eq!(title_lines(width,true),["Sim","ulaç","ão"]);
    }
    assert_eq!(title_lines(59.125,false),["Simulação"]);
    assert!(title_lines(94.421875,false).is_empty());
}

fn mono_width(text: &str) -> f32 {
    // Consolas 10 px, regular and bold, 1126 units per glyph. HTML normal
    // whitespace collapses the three spaces between the XYZ groups to one.
    let columns = text
        .split_ascii_whitespace()
        .map(|s| s.chars().count() + 1)
        .sum::<usize>()
        .saturating_sub(1);
    advance(columns as u32 * 1126, 10.)
}

fn percent_width(text: &str) -> f32 {
    // Segoe UI regular, 10 px.
    let units = text
        .chars()
        .map(|c| match c {
            '%' => 1676,
            '.' => 444,
            '0'..='9' => 1104,
            _ => unreachable!("unsupported metric percentage"),
        })
        .sum();
    advance(units, 10.)
}

/// Pass the drawing viewport, excluding the inspector and chrome. No hit
/// testing, painting or timeline translation occurs here.
pub fn layout(view: Vec2, tablet: bool, text: &DetailReadout) -> Layout {
    // workspace.css:100-101. Border-box width, 12 px outside each side.
    let width = (view.x - 2. * 12.).min(430.);
    let left = 1. + 12.;
    let top = 1. + 8.;
    let inner = width - 2. * left;
    let right = width - left;

    // workspace.css:137-139,165-167. Fixed caption advances from the main
    // DOM in detail-controls/reference/report.json, with padding, borders,
    // select width and gaps removed: "↺ Reiniciar" (600 10px) 49.34375 px,
    // "Velocidade" (10px) 48.234375 px, "↧" (600 17px) 9 px.
    let gap = 6.;
    let button_box = 2. * (7. + 1.);
    // Both short labels have the same minimum width in the real timeline.
    let play_w = match text.play {
        "Ⅱ Pausar" | "▶ Simular" => 85.,
        label => (button_box + advance(label.chars().map(semibold).sum(), 10.)).max(85.),
    };
    let reset_w = button_box + 49.34375;
    let speed_w = 48.234375 + 5. + 65.;
    // tablet.css:13-15. The grip's more specific min-width:0 still applies.
    let touch: f32 = if tablet { 44. } else { 0. };
    let restore_w = touch.max(9. + 2. * 4.);
    let restore_h = touch.max(18. + 2. * 3.);
    let button_h = touch.max(16. + 2. * (5. + 1.));
    let handle_w = inner - play_w - reset_w - speed_w - restore_w - 4. * gap;
    let handle_h = touch.max(27. + 15. * title_lines(handle_w,tablet).len() as f32);
    let row_h = handle_h.max(button_h).max(restore_h);
    let center = |x, w, h| Rect::from_min_size(pos2(x, top + (row_h - h) / 2.), vec2(w, h));
    let handle = center(left, handle_w, handle_h);
    let reset = center(handle.right() + gap + play_w + gap, reset_w, button_h);
    let restore = center(right - restore_w, restore_w, restore_h);

    let percent_w = percent_width(&text.percent);
    let percent = Rect::from_min_size(
        pos2(right - percent_w, top + row_h + 4.),
        vec2(percent_w, 14.),
    );
    let progress = Rect::from_min_size(pos2(left, percent.bottom() + 2.), vec2(inner, 20.));
    // The three observed runs fit in a single space-between flex row with
    // at least 12 px between columns on all three qualified viewports.
    let y = progress.bottom() + 3.;
    let time_w = mono_width(&text.time);
    let position_w = mono_width(&text.position);
    let volume_w = mono_width(&text.volume);
    // Flex distributes the odd 1/64 CSS pixel to the first of the two
    // gaps. The shorter whole-stock label leaves an odd remainder.
    let space = ((inner - time_w - position_w - volume_w) * 32.).ceil() / 64.;
    let readout = |x, w| Rect::from_min_size(pos2(x, y), vec2(w, 12.));
    let time = readout(left, time_w);
    let position = readout(time.right() + space, position_w);
    let volume = readout(right - volume_w, volume_w);
    let panel = Rect::from_min_size(pos2(0., 0.), vec2(width, volume.bottom() + 10. + 1.));
    Layout {
        panel,
        handle,
        restore,
        reset,
        play: center(handle.right() + gap, play_w, button_h),
        time,
        position,
        volume,
        progress,
        percent,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use oficina_parity::editor::detail_readout::{detail_readout, ReadoutState};

    #[test]
    fn whole_block_first_gap_gets_remainder() {
        let mut text = detail_readout(
            ReadoutState::Ready, 0., 288.29518944158207, [69.5, 3., 10.], 0.,
        ).unwrap();
        text.set_whole_volume(0.).unwrap();
        let row = layout(vec2(820., 683.), false, &text);
        assert_eq!(row.position.left(), 138.03125);
        assert_eq!(row.volume.left(), 312.53125);
    }

    #[test]
    fn six_local_dom_boxes_match_the_recorded_detail_controls() {
        let ready = detail_readout(
            ReadoutState::Ready,
            0.,
            221.7826870151464,
            [-4.002, 0., 10.],
            0.,
        )
        .unwrap();
        let paused = detail_readout(
            ReadoutState::ShankPause,
            7.4767566064376565,
            288.29518944158207,
            [69.48176896239167, 3., -12.252817689623917],
            147.29899529558963,
        )
        .unwrap();
        // Main fe9df17, detail-controls/reference/report.json. Rectangles
        // are relative to #sim-timeline, independent of panel placement.
        let desktop = vec2(820., 682.703125);
        let landscape = vec2(708., 638.);
        let portrait = vec2(452., 894.);
        for (view, tablet, text, size, handle, reset, restore, position) in [
            (
                desktop,
                false,
                &ready,
                [430., 103.],
                [13., 9.5, 94.421875, 27.],
                [204.421875, 9., 65.34375, 28.],
                [400., 11., 17., 24.],
                [110.53125, 120.96875],
            ),
            (
                desktop,
                false,
                &paused,
                [430., 117.],
                [13., 9., 59.125, 42.],
                [204.421875, 16., 65.34375, 28.],
                [400., 18., 17., 24.],
                [107.78125, 126.46875],
            ),
            (
                landscape,
                true,
                &ready,
                [430., 119.],
                [13., 9., 67.421875, 44.],
                [177.421875, 9., 65.34375, 44.],
                [373., 9., 44., 44.],
                [110.53125, 120.96875],
            ),
            (
                landscape,
                true,
                &paused,
                [430., 147.],
                [13., 9., 32.125, 72.],
                [177.421875, 23., 65.34375, 44.],
                [373., 23., 44., 44.],
                [107.78125, 126.46875],
            ),
            (
                portrait,
                true,
                &ready,
                [428., 119.],
                [13., 9., 65.421875, 44.],
                [175.421875, 9., 65.34375, 44.],
                [371., 9., 44., 44.],
                [109.53125, 120.96875],
            ),
            (
                portrait,
                true,
                &paused,
                [428., 147.],
                [13., 9., 30.125, 72.],
                [175.421875, 23., 65.34375, 44.],
                [371., 23., 44., 44.],
                [106.78125, 126.46875],
            ),
        ] {
            let m = layout(view, tablet, text);
            let rect = |r: Rect| [r.left(), r.top(), r.width(), r.height()];
            let [w, h] = size;
            assert_eq!(rect(m.panel), [0., 0., w, h]);
            assert_eq!(rect(m.handle), handle);
            assert_eq!(rect(m.reset), reset);
            assert_eq!(rect(m.restore), restore);
            assert_eq!(rect(m.percent), [w - 34.140625, h - 62., 21.140625, 14.]);
            assert_eq!(rect(m.progress), [13., h - 46., w - 26., 20.]);
            assert_eq!(rect(m.time), [13., h - 23., 71.484375, 12.]);
            assert_eq!(rect(m.position), [position[0], h - 23., position[1], 12.]);
            assert_eq!(rect(m.volume), [w - 172.453125, h - 23., 159.453125, 12.]);
        }
    }
}
