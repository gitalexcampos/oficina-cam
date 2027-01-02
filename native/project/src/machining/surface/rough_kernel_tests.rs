//! Each rule of the certificate alone, at its exact limit. The requests and
//! positions here are small enough to be checked by hand.
use super::stock::Stock;
use super::*;

/// A floor of 4 x 4 mm, 2 mm under the blank, and a flat cutter of 2 mm.
pub(super) fn request() -> Request {
    let z = -2.;
    Request {
        faces: vec![
            [[0., 0., z], [4., 0., z], [4., 4., z]],
            [[0., 0., z], [4., 4., z], [0., 4., z]],
        ],
        size: [4., 4., 2.],
        origin: [0.; 3],
        axes: [[1., 0., 0.], [0., 1., 0.], [0., 0., 1.]],
        kind: Kind::Flat,
        diameter: 2.,
        flute: 10.,
        reach: 20.,
        shank: 0.,
        taper: 0.,
        allowance: 0.,
        margin: [0.; 2],
        step: 1.,
        depth: 1.,
        top: 0.,
        bottom: z,
        tolerance: 0.125,
        safe: 3.,
        along_x: true,
    }
}

fn with(edit: impl Fn(&mut Request)) -> Request {
    let mut q = request();
    edit(&mut q);
    q
}

fn cone(q: &mut Request, taper: f64, flute: f64) {
    (q.kind, q.taper, q.flute) = (Kind::Taper, taper, flute);
}

fn free(budget: u64) -> Work<'static> {
    Work::new(budget, &|| false)
}

fn mm(v: f64) -> i128 {
    exact(v).unwrap()
}

#[test]
fn every_rule_of_the_domain_holds_alone() {
    type Edit = (&'static str, fn(&mut Request), fn(&mut Request));
    // The first change is the last one inside the domain.
    let edits: [Edit; 28] = [
        ("diameter", |_| (), |q| q.diameter = 0.),
        ("flute", |_| (), |q| q.flute = 0.),
        ("reach", |_| (), |q| q.reach = 0.),
        ("step", |_| (), |q| q.step = 0.),
        ("depth", |_| (), |q| q.depth = 0.),
        ("tolerance", |_| (), |q| q.tolerance = 0.),
        ("allowance", |_| (), |q| q.allowance = -0.125),
        ("margin in X", |_| (), |q| q.margin[0] = -0.125),
        ("margin in Y", |_| (), |q| q.margin[1] = -0.125),
        ("shank below zero", |_| (), |q| q.shank = -1.),
        ("shank", |q| q.shank = 2., |q| q.shank = 2_f64.next_up()),
        // The widest place of this cone measures 11.547005 mm.
        (
            "shank over a cone",
            |q| (cone(q, 30., 9.), q.shank = 11.547).1,
            |q| (cone(q, 30., 9.), q.shank = 11.5471).1,
        ),
        ("safe", |q| q.safe = 0.001, |q| q.safe = 0.),
        ("west", |_| (), |q| q.faces[0][0][0] = -0.001),
        ("east", |_| (), |q| q.faces[0][1][0] = 4.001),
        ("south", |_| (), |q| q.faces[0][0][1] = -0.001),
        ("north", |_| (), |q| q.faces[0][2][1] = 4.001),
        ("below", |_| (), |q| q.faces[0][0][2] = -2.001),
        (
            "above",
            |q| q.faces[0][0][2] = 0.,
            |q| q.faces[0][0][2] = 0.001,
        ),
        (
            "faces",
            |q| q.faces.resize(8, q.faces[0]),
            |q| q.faces.resize(9, q.faces[0]),
        ),
        ("no face", |q| q.faces.truncate(1), |q| q.faces.clear()),
        (
            "bands",
            |q| (q.size[1], q.step) = (100., 0.001),
            |q| (q.size[1], q.step) = (100.001, 0.001),
        ),
        ("layers", |q| q.depth = 0.0002, |q| q.depth = 0.00019),
        (
            "tip of a ball",
            |q| (q.kind, q.flute) = (Kind::Ball, 1.),
            |q| (q.kind, q.flute) = (Kind::Ball, 1_f64.next_down()),
        ),
        // At 30 degrees the cone starts 0.5 mm over the tip.
        (
            "tip of a cone",
            |q| cone(q, 30., 0.51),
            |q| cone(q, 30., 0.5),
        ),
        ("widest cone", |q| cone(q, 44.9, 9.), |q| cone(q, 45., 9.)),
        ("no cone", |q| cone(q, 0.1, 9.), |q| cone(q, 0., 9.)),
        (
            "needle",
            |q| cone(q, 0.1, 9.),
            |q| cone(q, 2_f64.powi(-60), 9.),
        ),
    ];
    for (what, last, past) in edits {
        assert!(Nominal::new(&with(last)).is_ok(), "{what}");
        let found = Nominal::new(&with(past)).err();
        assert_eq!(found, Some(Doubt::Domain), "{what}");
    }
    // Both ends of every band in one position of the program.
    let thin = with(|q| {
        q.size[0] = 0.0001;
        q.faces = vec![[[0., 0., -2.], [0.0001, 0., -2.], [0., 4., -2.]]];
    });
    assert_eq!(Nominal::new(&thin).err(), Some(Doubt::Domain));
}

/// Quarter turns only. A mirror or a tilt would change the part.
#[test]
fn only_four_orientations_exist() {
    let (x, y, z) = ([1., 0., 0.], [0., 1., 0.], [0., 0., 1.]);
    let back = |v: Point| v.map(|c| 0. - c);
    for axes in [
        [x, y, z],
        [y, back(x), z],
        [back(x), back(y), z],
        [back(y), x, z],
    ] {
        assert!(Nominal::new(&with(|q| q.axes = axes)).is_ok());
    }
    let half = 0.5_f64.sqrt();
    for axes in [
        [y, x, z],
        [x, back(y), z],
        [x, y, back(z)],
        [x, z, y],
        [x, x, z],
        [[half, half, 0.], [-half, half, 0.], z],
        [[1., 0.5, 0.], y, z],
        [[2., 0., 0.], [0., 0.5, 0.], z],
    ] {
        let found = Nominal::new(&with(|q| q.axes = axes)).err();
        assert_eq!(found, Some(Doubt::Domain), "{axes:?}");
    }
}

#[test]
fn shank_and_holder_keep_their_room() {
    let rows = [vec![[0, 0, 0], [4000, 0, -1500]]];
    let holds = |edit: fn(&mut Request)| {
        let q = with(edit);
        Nominal::new(&q).unwrap().reaches(&rows).is_ok()
    };
    assert!(holds(|q| q.reach = 2.));
    assert!(!holds(|q| q.reach = 2_f64.next_down()));
    assert!(holds(|q| q.flute = 2.));
    assert!(!holds(|q| q.flute = 2_f64.next_down()));
    // A known shank, no wider than the cutter, needs no room of its own. The
    // holder always does.
    assert!(holds(|q| (q.reach, q.shank) = (2., 2.)));
    assert!(!holds(|q| { (q.reach, q.shank) = (2_f64.next_down(), 2.) }));
    assert!(holds(|q| (q.flute, q.shank) = (1.5, 2.)));
    assert!(!holds(|q| {
        (q.flute, q.shank) = (1.5_f64.next_down(), 2.)
    }));
}

/// A contact belongs to the face and to the cutter lowered by the slack.
#[test]
fn a_contact_is_inside_the_face_and_the_cutter() {
    let q = request();
    let flat = Cutter::new(&q).unwrap();
    let (r, s) = (mm(1.), mm(0.125));
    // The face crosses the axis of the cutter, one radius to each side.
    let face = |z: i128| [[-r, 0, z], [r, 0, z], [-r, r, z]];
    let at = |z: i128, w: [i128; 2]| touches(&flat, &face(z), [0; 3], w, s).unwrap();
    let half = WEIGHT / 2;
    assert!(at(0, [0, 0]) && at(0, [WEIGHT, 0]) && at(0, [half, half]));
    // At the slack under the tip, and then one unit lower.
    assert!(at(-s, [half, 0]) && !at(-s - 1, [half, 0]));
    // On the rim, and then one unit past it.
    let wide = [[-r - 1, 0, 0], [r, 0, 0], [0, r, 0]];
    assert!(!touches(&flat, &wide, [0; 3], [0, 0], s).unwrap());
    // Places of the plane which are inside the cutter, but not of the face.
    let small = [[0; 3], [r / 2, 0, 0], [0, r / 2, 0]];
    let near = |w: [i128; 2]| touches(&flat, &small, [0; 3], w, s).unwrap();
    assert!(near([0, 0]) && near([half, half]));
    for outside in [[-1, 1], [1, -1], [half + 1, half], [half, half + 1]] {
        assert!(!near(outside), "{outside:?}");
    }
}

/// The surface of each cutter, 0.5 mm from its axis or along its cone.
#[test]
fn a_contact_is_never_below_the_cutter() {
    let inside = |edit: fn(&mut Request), d: f64, h: f64| {
        let cutter = Cutter::new(&with(edit)).unwrap();
        // Whole nanometres, multiplied before the division.
        let [d, h] = [d, h].map(|v| (v * 1e6).round() as i128 * ONE / 1000);
        cutter.holds(Wide::product(d, d).unwrap(), h, 1).unwrap()
    };
    let ball = |q: &mut Request| q.kind = Kind::Ball;
    // 1 - sqrt(0.75) mm over the tip.
    assert!(inside(ball, 0.5, 0.133975) && !inside(ball, 0.5, 0.133974));
    assert!(inside(ball, 1., 1.) && inside(ball, 1., 5.));
    assert!(!inside(ball, 1.000001, 5.));
    // The join is at 0.5 mm, with a radius of 0.866025 mm.
    let taper = |q: &mut Request| cone(q, 30., 2.5);
    assert!(inside(taper, 1.443375, 1.5) && !inside(taper, 1.443377, 1.5));
    assert!(inside(taper, 2.020724, 2.5) && !inside(taper, 2.020727, 9.));
    // Under the join only the round tip exists. The cone would reach 0.692.
    assert!(inside(taper, 0.599, 0.2) && !inside(taper, 0.65, 0.2));
}

/// Heights which the program may use, or the safe one in their place.
#[test]
fn a_height_out_of_its_range_becomes_the_safe_one() {
    let q = request();
    let rows: [&[Point]; 2] = [
        &[[0., 0., -1.], [4., 0., -1.5]],
        &[[4., 1., -1.25], [0., 1., -1.]],
    ];
    let pair = |heights: [f64; 2]| effective(&q, &rows, &[heights; 2], 1);
    assert_eq!(pair([-1.25, -1.25]), [-1.25, -1.25]);
    assert_eq!(pair([-1.26, 0.]), [3., 3.]);
    assert_eq!(pair([0., -0.5]), [0., 3.]);
    assert_eq!(pair([1., 3.5]), [1., 3.]);
    assert_eq!(pair([3.5, 1.]), [3., 3.]);
    assert_eq!(pair([f64::NAN; 2]), [3., 3.]);
    let first = |entry: f64| effective(&q, &rows, &[[entry, 0.]; 2], 0);
    assert_eq!((first(-1.), first(-1.01)), ([-1., 3.], [3., 3.]));
}

/// The plane keeps the guard over a level face, and no more is asked.
#[test]
fn a_plane_keeps_the_exact_guard() {
    let guard = mm(0.25) + RESERVE * ONE;
    let (r, big) = (mm(1.), mm(4.));
    let floor = [[-big, -big, 0], [big, -big, 0], [0, big, 0]];
    for kind in [Kind::Flat, Kind::Ball] {
        let cutter = Cutter::new(&with(|q| q.kind = kind)).unwrap();
        let clear = |h: i128, n: Normal| {
            let hull = [[0, 0, h + 1], [r, 0, h]];
            apart(&cutter, &floor, &hull, guard, n).unwrap()
        };
        let up = [0, 0, 1];
        assert!(clear(guard, up) && !clear(guard - 1, up), "{kind:?}");
        // Without a rising normal, or with one past its range, no proof.
        for n in [[0, 0, 0], [0, 0, -1], [1, 0, 0], [0, 0, NORMAL + 1]] {
            assert!(!clear(big, n), "{kind:?} {n:?}");
        }
        assert!(clear(big, [0, 0, NORMAL]), "{kind:?}");
    }
    // Beside a wall, the rim and its contact strip stay out of it.
    let wall = [[0, -big, 0], [0, big, 0], [0, 0, big]];
    let steep = [-NORMAL, 0, 1];
    for kind in [Kind::Flat, Kind::Ball] {
        let cutter = Cutter::new(&with(|q| q.kind = kind)).unwrap();
        let clear = |x: i128| apart(&cutter, &wall, &[[x, 0, 0]], guard, steep).unwrap();
        let rim = cutter.rim[0];
        // The plane leans 1 in 2^40, which costs less than 1 nm here.
        assert!(clear(rim + ONE / 1000) && !clear(rim), "{kind:?}");
    }
}

/// The spans of one move leave no part of it without a surface below.
#[test]
fn coverage_runs_from_the_start_to_the_end() {
    let q = request();
    let nominal = Nominal::new(&q).unwrap();
    // 4 um over the floor, and the tolerance allows 125 um more.
    let covered = |h: i64, spans: &[Span]| {
        let (a, b) = ([0, 0, h], [4000, 0, h]);
        nominal.covered(a, b, nominal.layers[1].level, spans, &free(100))
    };
    let floor = |end: i128| Span {
        end,
        face: None,
        at: [[0; 2]; 2],
    };
    let refused = Err(Doubt::Cover);
    assert_eq!(covered(-1871, &[floor(PARTS)]), Ok(()));
    assert_eq!(covered(-1870, &[floor(PARTS)]), refused);
    assert_eq!(covered(-1871, &[floor(7), floor(PARTS)]), Ok(()));
    for spans in [
        vec![],
        vec![floor(PARTS - 1)],
        vec![floor(PARTS + 1)],
        vec![floor(0), floor(PARTS)],
        vec![floor(7), floor(7), floor(PARTS)],
        vec![floor(9), floor(7), floor(PARTS)],
        vec![floor(PARTS), floor(PARTS)],
        // Refused before its position is calculated.
        vec![floor(i128::MAX)],
    ] {
        assert_eq!(covered(-1871, &spans), refused, "{}", spans.len());
    }
    // The floor itself, by its first face, from corner to corner.
    let face = |i: usize, at: [[i128; 2]; 2]| Span {
        end: PARTS,
        face: Some(i),
        at,
    };
    let corners = [[0, 0], [WEIGHT, 0]];
    assert_eq!(covered(-1871, &[face(0, corners)]), Ok(()));
    assert_eq!(covered(-1870, &[face(0, corners)]), refused);
    assert_eq!(covered(-1871, &[face(2, corners)]), refused);
    // Each end of the span needs its own contact.
    assert_eq!(covered(-1871, &[face(0, [[0, 0]; 2])]), refused);
    assert_eq!(covered(-1871, &[face(0, [[WEIGHT, 0]; 2])]), refused);
    // The level of the first layer covers a position above the floor.
    let first = |h: i64| {
        let level = nominal.layers[0].level;
        nominal.covered([0, 0, h], [4000, 0, h], level, &[floor(PARTS)], &free(9))
    };
    assert_eq!((first(-875), first(-874)), (Ok(()), refused));
}

/// Rows 0.5 mm apart open a pocket 2 mm under the blank. A rapid inside it
/// keeps 0.5 mm over the floor and never reaches the uncut stock.
#[test]
fn a_low_rapid_needs_removed_stock() {
    let (a, b) = ([3000, 3000, 0], [6000, 4500, 0]);
    let pocket = |gap: i64| -> Vec<Vec<Grid>> {
        let row = |i: i64| vec![[0, gap * i, -2000], [9000, gap * i, -2000]];
        (0..=9000 / gap).map(row).collect()
    };
    let open = |kind: Kind, rows: &[Vec<Grid>], [a, b]: [Grid; 2], h: i64, index: usize| {
        let q = with(|q| (q.size, q.kind) = ([9., 9., 3.], kind));
        let cutter = Cutter::new(&q).unwrap();
        let stock = Stock::new(&q, &cutter, rows, [0; 3]).unwrap();
        stock.free(a, b, h, index, &free(10_000_000)).unwrap()
    };
    let flat =
        |rows: &[Vec<Grid>], way: [Grid; 2], h: i64| open(Kind::Flat, rows, way, h, rows.len());
    let (rows, way) = (pocket(500), [a, b]);
    assert!(flat(&rows, way, -1499) && !flat(&rows, way, -1500));
    // A rapid without displacement has the same rule.
    assert!(flat(&rows, [a, a], -1499) && !flat(&rows, [a, a], -1500));
    // Rows still to come remove nothing, and no gap between rows is free.
    assert!(!open(Kind::Flat, &rows, way, -1499, 9));
    for missing in 4..8 {
        let mut wrong = rows.clone();
        wrong.drain(missing..missing + 4);
        assert!(!flat(&wrong, way, -1499), "{missing}");
    }
    // A vertical part has no length. The rest of its row still counts.
    let mut lifted = rows.clone();
    for row in &mut lifted {
        let y = row[0][1];
        let up = [-2000, -1000, -2000].map(|z| [4500, y, z]);
        row.splice(1..1, up);
    }
    assert!(flat(&lifted, way, -1499) && !flat(&lifted, way, -1500));
    // Without any removed stock, the whole blank stays below.
    assert!(flat(&[], way, 501) && !flat(&[], way, 500));
    // The straight way is free here, and the corner of its rectangle is not.
    let mut corner = rows.clone();
    for row in &mut corner[9..] {
        row[0][0] = 5500;
    }
    let at = |k: i64| [3000 + 100 * k, 3000 + 50 * k, 0];
    for k in 0..30 {
        assert!(flat(&corner, [at(k), at(k + 1)], -1499), "{k}");
    }
    assert!(!flat(&corner, way, -1499));
    // Past the end of the rows only their round ends are cut.
    let mut short = rows.clone();
    for row in &mut short {
        row[1][0] = 7900;
    }
    let end = |x: i64| flat(&short, [[x, 4750, 0]; 2], -1499);
    assert!(end(7800) && !end(7880));
    // A round tip leaves crests of 1.25 um between rows 0.1 mm apart.
    let fine = pocket(100);
    let round = |h: i64| open(Kind::Ball, &fine, [a, [4000, 3500, 0]], h, fine.len());
    assert!(round(-1498) && !round(-1499));
}
