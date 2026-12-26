//! The planner constructs both raster families. The helper receives
//! untrimmed centre lines and splits them around the expanded island.
use std::ptr::{addr_of_mut, read_unaligned, write_unaligned};

static mut INPUT: [u8; 2048] = [0; 2048];
static mut OUTPUT: [u8; 2500] = [0; 2500];
static mut LENGTH: u32 = 0;

#[no_mangle]
pub extern "C" fn alloc(len: u32) -> u32 {
    if len > 2048 || len < 148 { return 0; }
    addr_of_mut!(INPUT) as u32
}
#[no_mangle]
pub extern "C" fn result_len() -> u32 { unsafe { LENGTH } }
#[no_mangle]
pub extern "C" fn result_ptr() -> u32 { addr_of_mut!(OUTPUT) as u32 }

fn coord(i: usize) -> i32 {
    let ptr = addr_of_mut!(INPUT) as *const u8;
    let mm = unsafe { read_unaligned(ptr.add(4 + i * 8).cast::<f64>()) };
    (mm * 1000.0).round() as i32
}
struct Batch {
    count: usize,
    margin: i32,
}
impl Batch {
    fn span(&mut self, d: usize, y: i32, a: i32, b: i32) {
        if self.count >= 48 { self.count = 49; return; }
        let out = addr_of_mut!(OUTPUT) as *mut u8;
        unsafe {
            let mut dest = out.add(4 + self.count * 52);
            write_unaligned(dest.cast::<u32>(), 2);
            dest = dest.add(4);
            for x in [a, b] {
                let row = if d == 0 { [x, y, coord(14)] } else { [y, x, coord(14)] };
                for n in row {
                    write_unaligned(dest.cast::<f64>(), n as f64 / 1000.);
                    dest = dest.add(8);
                }
            }
        }
        self.count += 1;
    }
    fn trim(&mut self, d: usize, y: i32, a: i32, b: i32) {
        if y < coord(7-d)-self.margin || y > coord(10-d)+self.margin {
            self.span(d, y, a, b);
        } else {
            self.span(d, y, a, coord(6+d)-self.margin);
            self.span(d, y, coord(9+d)+self.margin, b);
        }
    }
}

#[cfg(planner)]
#[no_mangle]
pub extern "C" fn planner_abi() -> u32 { 1 }
#[cfg(not(planner))]
#[no_mangle]
pub extern "C" fn helper_abi() -> u32 { 1 }

#[cfg_attr(planner, export_name = "plan")]
#[cfg_attr(not(planner), export_name = "clip")]
pub extern "C" fn run(ptr: u32, len: u32) -> u32 {
    if ptr == 0 || ptr != alloc(len) { return 1; }
    let n = unsafe { read_unaligned(ptr as *const u32) } as usize;
    if n > 84 || n * 24 + 4 != len as usize || n % 2 != 0 { return 2; }
    let margin = coord(12)/2 + coord(15);
    let mut batch = Batch { count: 0, margin };
    #[cfg(planner)]
    {
        if n != 6 || coord(13) <= 0 { return 3; }
        for d in 0..2 {
            let mut y = coord(1-d) + margin;
            while y <= coord(4-d)-margin && batch.count <= 48 {
                batch.trim(d, y, coord(d)+margin, coord(3+d)-margin);
                y += coord(13);
            }
        }
    }
    #[cfg(not(planner))]
    for i in (18..n*3).step_by(6) {
        let d = (coord(i) == coord(i+3)) as usize;
        batch.trim(d, coord(i+1-d), coord(i+d), coord(i+3+d));
    }
    if batch.count == 0 || batch.count > 48 { return 4; }
    unsafe {
        write_unaligned(result_ptr() as *mut u32, batch.count as u32);
        LENGTH = 4 + 52 * batch.count as u32;
    }
    0
}
