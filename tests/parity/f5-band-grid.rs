//! Test-only check of positions on a cardinal G54 grid with unclipped stock.
//! Not a certificate of contact, material removal, clearance or operation eligibility.
use serde_json::Value;
use std::process::Command;

type Pt = [f64; 3];
type Rows = Vec<Vec<Pt>>;
type Tick = [i64; 3];
type Check<T> = Result<T, &'static str>;

fn require(condition: bool, reason: &'static str) -> Check<()> {
    if !condition {
        return Err(reason);
    }
    Ok(())
}

fn finite(v: f64) -> Check<f64> {
    require(v.is_finite() && v.abs() <= 1e6, "domain")?;
    Ok(v)
}

// JS Math.round, including ties at negative half steps. Do not add 0.5 first.
fn quant(x: f64, zero: f64) -> Check<i64> {
    let u = (finite(x)? - zero) * 1000.;
    let down = u.floor();
    require(u.is_finite() && u.abs() <= 2e9, "range")?;
    Ok(down as i64 + i64::from(u - down >= 0.5))
}

struct Layout {
    main: usize,
    zero: Pt,
    axis: usize,
    sign: i64,
    ends: [i64; 2],
    cross: Vec<i64>,
    levels: Vec<i64>,
}

impl Layout {
    // Only trusted dimensions and settings from the test request. Never read the reply here.
    fn derive(size: Pt, p: &Value) -> Check<Self> {
        let v = |name: &str| finite(p[name].as_f64().ok_or("parameter")?);
        require(
            p["operation"] == "rough"
                && p["areaMode"] == "stock"
                && p["meshMode"] == "adaptive"
                && p["originRef"] == "custom"
                && p["originZ"] == "custom"
                && p["pathControl"] == "continuous",
            "scope",
        )?;
        require(size.iter().all(|&x| x > 0. && finite(x).is_ok()), "size")?;
        let (axis, sign) = match p["originAxis"].as_str() {
            Some("x+") => (0, 1),
            Some("y+") => (1, 1),
            Some("x-") => (0, -1),
            Some("y-") => (1, -1),
            _ => return Err("axis"),
        };
        let direction = match p["direction"].as_str() {
            Some("x") => 0,
            Some("y") => 1,
            _ => return Err("direction"),
        };
        let main = axis ^ direction;
        let side = 1 - main;
        let zero = [v("originX")?, v("originY")?, v("originZValue")?];
        let margins = [v("marginX")?, v("marginY")?];
        let step = v("step")?;
        let depth = v("depth")?;
        let top = v("top")?;
        let bottom = -size[2];
        require(
            step > 0. && depth > 0. && top > bottom && margins.iter().all(|&x| x >= 0.),
            "dimensions",
        )?;
        let span = size[side] + 2. * margins[side];
        let intervals = (span / step).ceil();
        let layers = ((top - bottom) / depth).ceil();
        require(
            intervals >= 1. && layers >= 1. && (intervals + 1.) * layers <= 175000.,
            "budget",
        )?;
        let ends = [
            quant(-margins[main], zero[main])?,
            quant(size[main] + margins[main], zero[main])?,
        ];
        require(ends[0] < ends[1], "ends")?;
        let mut cross = Vec::new();
        for j in 0..=intervals as usize {
            let position = -margins[side] + span * j as f64 / intervals;
            let tick = quant(position, zero[side])?;
            require(cross.last().is_none_or(|&prior| prior < tick), "collapsed")?;
            cross.push(tick);
        }
        let mut levels = Vec::new();
        for layer in 1..=layers as usize {
            // Preserve the binary64 operation order of surface-resolution.js.
            let z = (top - layer as f64 * depth).max(bottom);
            let level = ((z - zero[2]) * 1000. - 1e-8).ceil();
            require(level.is_finite() && level.abs() <= 2e9, "level range")?;
            levels.push(level as i64);
        }
        Ok(Self {
            main,
            zero,
            axis,
            sign,
            ends,
            cross,
            levels,
        })
    }

    fn work(&self, q: Tick) -> Tick {
        let s = self.sign;
        if self.axis == 0 {
            [s * q[0], s * q[1], q[2]]
        } else {
            [s * q[1], -s * q[0], q[2]]
        }
    }

    fn inspect(&self, rows: &Rows, work: &[Vec<Tick>]) -> Check<usize> {
        let per = self.cross.len();
        require(
            rows.len() == per * self.levels.len() && work.len() == rows.len(),
            "count",
        )?;
        let mut total = 0;
        for (i, row) in rows.iter().enumerate() {
            require(row.len() >= 2 && work[i].len() == row.len(), "length")?;
            total += row.len();
            require(total <= 350000, "budget")?;
            let j = i % per;
            let reverse = j % 2;
            let mut prior = self.ends[reverse];
            for (k, pt) in row.iter().enumerate() {
                let mut q = [0i64; 3];
                for a in 0..3 {
                    q[a] = quant(pt[a], self.zero[a])?;
                    require(self.zero[a] + q[a] as f64 / 1000. == pt[a], "raw")?;
                }
                require(q[1 - self.main] == self.cross[j], "band")?;
                let u = q[self.main];
                if k == 0 {
                    require(u == self.ends[reverse], "first")?;
                }
                if k + 1 == row.len() {
                    require(u == self.ends[1 - reverse], "last")?;
                }
                require(
                    if reverse == 0 { u >= prior } else { u <= prior },
                    "direction",
                )?;
                require(q[2] >= self.levels[i / per], "level")?;
                require(self.work(q) == work[i][k], "G54")?;
                prior = u;
            }
        }
        Ok(total)
    }
}

fn layout(record: &Value) -> Check<Layout> {
    let size = serde_json::from_value(record["size"].clone()).map_err(|_| "size")?;
    Layout::derive(size, &record["p"])
}

fn inspect_record(record: &Value) -> (Layout, Rows, Vec<Vec<Tick>>) {
    let g = layout(record).unwrap();
    let rows: Rows = serde_json::from_value(record["paths"].clone()).unwrap();
    let work: Vec<Vec<Tick>> = serde_json::from_value(record["work"].clone()).unwrap();
    assert_eq!(g.inspect(&rows, &work), Ok(rows.iter().map(Vec::len).sum()));
    (g, rows, work)
}

#[test]
fn verify_bands_against_frozen_inputs() {
    let output = Command::new("node")
        .arg(std::env::var("F5_GRID_REFERENCE").unwrap())
        .current_dir(std::env::var("F5_GRID_ROOT").unwrap())
        .output()
        .unwrap();
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    let data: Value = serde_json::from_slice(&output.stdout).unwrap();
    let checks = data["checks"].as_array().unwrap();
    assert_eq!(checks.len(), 12);
    let mut count = 0;
    let mut points = 0;
    for record in checks {
        let (g, mut rows, mut work) = inspect_record(record);
        count += rows.len();
        points += rows.iter().map(Vec::len).sum::<usize>();
        for i in [0, rows.len() / 2, rows.len() - 1] {
            let gone = rows.remove(i);
            let tick = work.remove(i);
            assert_eq!(g.inspect(&rows, &work), Err("count"));
            rows.insert(i, gone);
            work.insert(i, tick);
        }
        let side = 1 - g.main;
        let old = rows[0][0];
        rows[0][0][side] += 0.0000001;
        assert_eq!(g.inspect(&rows, &work), Err("raw"));
        rows[0][0] = old;
        work[0][0][0] += 1;
        assert_eq!(g.inspect(&rows, &work), Err("G54"));
        work[0][0][0] -= 1;
        for pt in &mut rows[1] {
            pt[side] = old[side];
        }
        assert_eq!(g.inspect(&rows, &work), Err("band"));
    }
    assert_eq!((count, points), (888, 7026));
    let levels = data["levels"].as_array().unwrap();
    assert_eq!(levels.len(), 6);
    for (record, expected) in levels.iter().zip([-1133, -1133, -1134, -999, -1000, -1000]) {
        let (g, mut rows, mut work) = inspect_record(record);
        assert_eq!(g.levels[0], expected);
        assert_eq!(work[0][0][2], expected);
        work[0][0][2] -= 1;
        rows[0][0][2] = g.zero[2] + (expected - 1) as f64 / 1000.;
        assert_eq!(g.inspect(&rows, &work), Err("level"));
    }
    let turns = data["turns"].as_array().unwrap();
    assert_eq!(turns.len(), 12);
    for record in turns {
        inspect_record(record);
    }
    let (g, mut rows, mut work) = inspect_record(&data["repeat"]);
    assert_eq!(g.cross, [0, 1]);
    rows[1] = rows[0].iter().rev().copied().collect();
    work[1] = work[0].iter().rev().copied().collect();
    assert_eq!(g.inspect(&rows, &work), Err("band"));
    assert_eq!(layout(&data["collapsed"]).err(), Some("collapsed"));
    println!("grid: 12 jobs {count} rows {points} points, 6 level controls, 12 rotated ties, duplicate and collapse refused");
}
