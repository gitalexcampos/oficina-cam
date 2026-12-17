//! Streaming RS274 motion blocks. The caller passes only validated path
//! events, in order. No arc fitting, path simplification or new moves here.
use std::cell::RefCell;
const CAPACITY: usize = 1024;
type Event = [f64; 9];
const INVALID: i32 = -1;
const TOO_LONG: i32 = -2;
const UNKNOWN: i128 = i128::MIN;

// Decimal digits of the exact binary64 times 10^places, rounded half away
// from zero as in Number.toFixed. Multiplying a float by 1000 before rounding
// can change a half-way decision, e.g. the binary64 value of 1.0005.
#[inline]
pub(crate) fn scaled(value: f64, places: u32) -> Result<i128, i32> {
    if !value.is_finite() || value.abs() >= 1e21 {
        return Err(INVALID);
    }
    let bits = value.to_bits();
    let exponent = ((bits >> 52) & 2047) as i32;
    let shift = 1075 - exponent - places as i32;
    if shift >= 80 {
        return Ok(0);
    }
    let mantissa = (bits & ((1_u64 << 52) - 1)) | (1_u64 << 52);
    let magnitude = if places == 3 && (1..64).contains(&shift) {
        ((mantissa * 125 + (1_u64 << (shift - 1))) >> shift) as i128
    } else {
        let product = (mantissa as i128) * if places == 3 { 125 } else { 15625 };
        if shift <= 0 {
            product << (-shift)
        } else {
            (product + (1_i128 << (shift - 1))) >> shift
        }
    };
    Ok(if value < 0. { -magnitude } else { magnitude })
}

// The sign is carried separately so that -0.0004 prints as -0.000,
// while a genuine -0.0 prints as 0.000. Both are zero for modal equality.
#[inline]
fn word(out: &mut Vec<u8>, letter: u8, ticks: i128, negative: bool, places: usize) {
    out.extend([b' ', letter]);
    if negative {
        out.push(b'-');
    }
    let mut input = ticks.unsigned_abs();
    let mut digits = [b'0'; 32];
    let mut first = digits.len();
    // The normal machine-coordinate range fits a u64, including six-place IJK.
    while input > u64::MAX as u128 {
        first -= 1;
        digits[first] += (input % 10) as u8;
        input /= 10;
    }
    let mut rest = input as u64;
    while rest > 0 {
        first -= 1;
        digits[first] += (rest % 10) as u8;
        rest /= 10;
    }
    let dot = digits.len() - places;
    out.extend_from_slice(&digits[first.min(dot - 1)..dot]);
    out.push(b'.');
    out.extend_from_slice(&digits[dot..]);
}

struct Writer {
    frame: [f64; 12],
    events: Vec<Event>,
    out: Vec<u8>,
    position: [i128; 3],
    motion: u8,
    plane: u8,
    feed: i128,
    post: u32,
}
impl Writer {
    fn new(post: u32, safe: i128) -> Self {
        Self {
            frame: [0.; 12],
            events: vec![[0.; 9]; CAPACITY],
            out: Vec::with_capacity(CAPACITY * 44),
            position: [UNKNOWN, UNKNOWN, safe],
            motion: 0,
            plane: 0,
            feed: UNKNOWN,
            post,
        }
    }
    fn line(&mut self, text: &[u8]) {
        self.out.extend_from_slice(text);
        self.out.push(b'\n');
    }
    fn change_plane(&mut self, plane: u8) {
        if plane != self.plane {
            self.line(&[b'G', b'1', b'7' + plane]);
            self.plane = plane;
        }
    }
    fn work(&self, p: [f64; 3]) -> [f64; 3] {
        let d = [
            p[0] - self.frame[0],
            p[1] - self.frame[1],
            p[2] - self.frame[2],
        ];
        std::array::from_fn(|i| {
            let j = 3 + 3 * i;
            0. + self.frame[j] * d[0] + self.frame[j + 1] * d[1] + self.frame[j + 2] * d[2]
        })
    }
    fn event(&mut self, e: Event) -> Result<(), i32> {
        let code = e[0] as u8;
        if code == 11 || code == 12 {
            self.motion = 255;
            self.line(if code == 11 { b"G61" } else { b"G64" });
            return Ok(());
        }
        if code == 13 {
            self.change_plane(0);
            self.event([0., 0., 0., e[3], 0., 0., 0., 0., 0.])?;
            self.line(b"M5");
            self.line(if self.post == 2 { b"M2" } else { b"M30" });
            return Ok(());
        }
        // 0 rapid Z, 1 rapid XY, 2 plunge, 3 line, 4 drill, 5..10 arcs.
        // Validated arcs are already in work coordinates and use a right-handed
        // ordered basis XY, ZX or YZ. Raw rapid Z and plunge use model Z.
        let p = [e[1], e[2], e[3]];
        let (mode, axes, xyz): (u8, u8, [f64; 3]) = match code {
            0 | 2 => (code / 2, 4, [0., 0., p[2] - self.frame[2]]),
            1 => (0, 3, self.work(p)),
            3 | 4 => (1, if code == 4 { 4 } else { 7 }, self.work(p)),
            5..=10 => {
                self.change_plane((code - 5) / 2);
                (2 + (code - 5) % 2, 7, p)
            }
            _ => return Err(INVALID),
        };
        let mut next = self.position;
        for i in 0..3 {
            if axes & (1 << i) != 0 {
                next[i] = scaled(xyz[i], 3)?;
            }
        }
        let feed = if mode == 0 {
            self.feed
        } else {
            if e[4] <= 0. {
                return Err(INVALID);
            }
            scaled(e[4], 3)?.max(1)
        };
        // A zero-length cutting block cannot consume its F word. Check the
        // uncompressed GRBL block first, even for a redundant move.
        let skip = mode != 0 && next == self.position;
        let start = self.out.len();
        let explicit = mode != 1 || self.motion != mode;
        self.out.extend([b'G', b'0' + mode]);
        for i in 0..3 {
            if axes & (1 << i) != 0 {
                word(&mut self.out, b"XYZ"[i], next[i], xyz[i] < 0., 3);
            }
        }
        let mut words = axes.count_ones() as usize;
        if mode >= 2 {
            let letters = [b"IJ", b"KI", b"JK"][self.plane as usize];
            for i in 0..2 {
                let v = e[5 + i] - e[7 + i];
                word(&mut self.out, letters[i], scaled(v, 6)?, v < 0., 6);
            }
            words += 2;
        }
        let before_feed = self.out.len();
        if mode != 0 && (self.post == 1 || feed != self.feed) {
            word(&mut self.out, b'F', feed, false, 3);
            words += 1;
        }
        if self.post == 1 && self.out.len() - start - words > 79 {
            return Err(TOO_LONG);
        }
        if skip {
            self.out.truncate(start);
            return Ok(());
        }
        if mode != 0 && feed == self.feed {
            self.out.truncate(before_feed);
        }
        if !explicit {
            let end = self.out.len();
            self.out.copy_within(start + 3..end, start);
            self.out.truncate(end - 3);
        }
        if self.post == 1 && self.out.len() - start > 79 {
            let mut dst = start;
            for src in start..self.out.len() {
                let value = self.out[src];
                if value != b' ' {
                    self.out[dst] = value;
                    dst += 1;
                }
            }
            self.out.truncate(dst);
        }
        self.out.push(b'\n');
        self.position = next;
        self.motion = mode;
        self.feed = feed;
        Ok(())
    }
}

thread_local! {static NC:RefCell<Option<Writer>>=const {RefCell::new(None)};}
#[no_mangle]
pub extern "C" fn nc_init(post: u32, safe: f64) -> usize {
    let Ok(safe) = scaled(safe, 3) else { return 0 };
    NC.with(|cell| {
        cell.borrow_mut()
            .insert(Writer::new(post, safe))
            .frame
            .as_mut_ptr() as usize
    })
}
#[no_mangle]
pub extern "C" fn nc_events() -> *mut f64 {
    NC.with(|cell| {
        cell.borrow_mut()
            .as_mut()
            .unwrap()
            .events
            .as_mut_ptr()
            .cast()
    })
}
#[no_mangle]
pub extern "C" fn nc_write(count: usize) -> i32 {
    if count > CAPACITY {
        return INVALID;
    }
    NC.with(|cell| {
        let mut state = cell.borrow_mut();
        let w = state.as_mut().unwrap();
        w.out.clear();
        for i in 0..count {
            if let Err(error) = w.event(w.events[i]) {
                return error;
            }
        }
        w.out.len() as i32
    })
}
#[no_mangle]
pub extern "C" fn nc_output() -> *const u8 {
    NC.with(|cell| cell.borrow().as_ref().unwrap().out.as_ptr())
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn binary_ties_and_limits() {
        assert_eq!(scaled(-0.0625, 3), Ok(-63));
        assert_eq!(scaled(1.0005, 3), Ok(1000));
        assert_eq!(scaled(1.0055, 3), Ok(1006));
        assert_eq!(scaled(0.0000005, 6), Ok(0));
        assert_eq!(scaled(1e20, 3), Ok(100000000000000000000000));
        assert_eq!(scaled(f64::NAN, 3), Err(INVALID));
        assert_eq!(scaled(1e21, 6), Err(INVALID));
    }
    #[test]
    fn empty_move_preserves_feed() {
        let mut w = Writer::new(0, 5000);
        w.frame[3] = 1.;
        w.frame[7] = 1.;
        w.frame[11] = 1.;
        for (x, feed) in [(1., 900.), (1., 800.), (2., 800.)] {
            w.event([3., x, -0.0001, -1., feed, 0., 0., 0., 0.])
                .unwrap();
        }
        assert_eq!(
            w.out,
            b"G1 X1.000 Y-0.000 Z-1.000 F900.000\nX2.000 Y-0.000 Z-1.000 F800.000\n"
        );
    }
}
