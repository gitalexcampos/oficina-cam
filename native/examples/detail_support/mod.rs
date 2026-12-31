//! Trusted, local binary fixtures. This is not a project format or a public API.
//! The host supplies a resolved grid, prepared stock parameters and clipped spans.
use oficina_parity::cam::region_grid::DetailGrid;
use oficina_parity::cam::region_playback::{Cut, DetailPlayback, Profile};
use oficina_parity::cam::region_seed::{seed_detail, RestStock, SeedParams, StockEnvelope};

pub struct Probe {
    pub stock: DetailPlayback,
    pub meta: [f64; 6],
}

fn count(n: f64) -> usize {
    assert!(n >= 0. && n.fract() == 0. && n <= 810_000.);
    n as usize
}

impl Probe {
    pub fn new(v: &[f64]) -> Self {
        let [nx, ny, dx, dy, x, y, w, d, z, top, stock_top, bottom_margin, allowance, mode, sx, sy, h, x0, y0, requested, ref heights @ ..] =
            *v
        else {
            panic!("missing fixture header")
        };
        let grid = DetailGrid {
            cells: [count(nx), count(ny)],
            pitch: [dx, dy],
            origin_xy: [x, y],
            requested_spacing: requested,
            effective_spacing: dx.max(dy),
            sampling_limited: dx.max(dy) > requested * (1. + 1e-9),
            undercut: false,
            barrel_bands: false,
        };
        let cells = [count(sx), count(sy)];
        assert_eq!(heights.len(), cells[0] * cells[1]);
        assert!(matches!(mode, 0. | 1. | 2.));
        let params = SeedParams {
            top,
            stock_top: stock_top.is_finite().then_some(stock_top),
            bottom_margin,
            allowance,
            envelope: (mode == 1.).then_some(StockEnvelope { cells, h, heights }),
            rest: (mode == 2.).then_some(RestStock {
                origin_xy: [x0, y0],
                cells,
                h,
                heights,
            }),
        };
        let seed = seed_detail(&grid, [w, d, z], params).unwrap();
        let meta = [
            seed.top,
            seed.bottom,
            seed.max_initial_height,
            seed.source_resolution.unwrap_or(0.),
            0.,
            1.,
        ];
        let stock = DetailPlayback::new(grid, seed).unwrap();
        Self { stock, meta }
    }

    pub fn apply(&mut self, command: &[f64]) {
        let [action, radius, ax, ay, az, bx, by, bz] = *command else {
            panic!("invalid span")
        };
        match action {
            0. => self.stock.reset(),
            1. | 2. => {
                self.stock
                    .cut(Cut {
                        from: [ax, ay, az],
                        to: [bx, by, bz],
                        radius,
                        profile: if action == 1. {
                            Profile::Flat
                        } else {
                            Profile::Ball
                        },
                    })
                    .unwrap();
            }
            _ => panic!("invalid fixture profile"),
        }
        self.meta[4] = self.stock.material().removed();
        self.meta[5] = self.stock.material().revision() as f64;
    }
}
