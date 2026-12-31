//! fe9df17, tests/auto/ui/path-display.test.mjs, ARQ-3D7C49FC54F2.
//! The input to this layer is the rounded motion stream with entry metadata
//! already resolved by the caller. No motion plan is generated in these tests.

use oficina_parity::render::path_preview::{
    sample, Category,
    Category::{Cut, Entry, Travel},
    Envelope, Motion, Point,
};

// Lines 11–13: [10,10,5], zero margins, radius 1, flute 6, stock bottom -5.
const STOCK: Envelope = Envelope {
    low: [-1., -1., -11.],
    high: [11., 11., 0.],
};

const fn motion(start: Point, end: Point, category: Category) -> Motion {
    Motion {
        start,
        end,
        category,
    }
}

const LEFT: Point = [-4., 5., -1.];
const RIGHT: Point = [14., 5., -1.];
const LO: Point = [-1., 5., -1.];
const HI: Point = [11., 5., -1.];

#[test]
fn crossing_stock_clips_the_middle_and_preserves_its_category() {
    // AST-F849FBE167FB, AST-365D6295F087, AST-B90DF3DE1D38 (L18–23).
    for category in [Entry, Cut] {
        let input = motion(LEFT, RIGHT, category);
        assert_eq!(
            STOCK.parts(input).collect::<Vec<_>>(),
            [
                motion(LEFT, LO, Travel),
                motion(LO, HI, category),
                motion(HI, RIGHT, Travel),
            ]
        );
    }
}

#[test]
fn plunge_exterior_rapid_and_descending_finish() {
    // AST-FE2DEDD234AF (L24): the plunge first touches the stock at Z0.
    let plunge = motion([5., 5., 2.], [5., 5., -2.], Entry);
    let top = [5., 5., 0.];
    assert_eq!(
        STOCK.parts(plunge).collect::<Vec<_>>(),
        [
            motion(plunge.start, top, Travel),
            motion(top, plunge.end, Entry)
        ]
    );

    // AST-0B3E2C29F895, AST-EE7E39AE4AEB, AST-BFBAA8FDBFF4 (L25–27).
    for input in [
        motion([-4., -4., -1.], [-3., -3., -1.], Cut),
        motion([1., 1., 4.], [8., 8., 4.], Cut),
        motion([1., 1., -1.], [8., 8., -1.], Travel),
    ] {
        assert_eq!(
            STOCK.parts(input).collect::<Vec<_>>(),
            [motion(input.start, input.end, Travel)]
        );
    }

    // AST-967586AD8573, AST-BE73B29EA48C, AST-7E0E8D2106D2 (L28–30).
    // Same descending coordinates, different certified categories.
    for input in [
        motion([2., 2., 0.], [3., 2., -1.], Entry),
        motion([2., 2., 0.], [3., 2., -1.], Cut),
        motion([3., 2., -1.], [4., 2., -1.], Cut),
    ] {
        assert_eq!(STOCK.parts(input).collect::<Vec<_>>(), [input]);
    }
}

#[test]
fn zero_length_corner_touch_and_flute_boundary() {
    // Additional motionDisplayParts probes with the same simple stock.
    let point = [0.; 3];
    assert_eq!(STOCK.parts(motion(point, point, Cut)).count(), 0);
    let tangent = motion([-2., 0., -1.], [0., -2., -1.], Cut);
    let below = motion([0., 5., -11.001], [10., 5., -11.001], Cut);
    for input in [tangent, below] {
        assert_eq!(
            STOCK.parts(input).collect::<Vec<_>>(),
            [motion(input.start, input.end, Travel)]
        );
    }
    let boundary = motion([-1., -1., -11.], [-1., 11., -11.], Cut);
    assert_eq!(STOCK.parts(boundary).collect::<Vec<_>>(), [boundary]);
    let through = motion([0., 5., -12.], [0., 5., -10.], Cut);
    let contact = [0., 5., -11.];
    assert_eq!(
        STOCK.parts(through).collect::<Vec<_>>(),
        [
            motion(through.start, contact, Travel),
            motion(contact, through.end, Cut)
        ]
    );
}

#[test]
fn tiny_budgets_reserve_entry_first_but_emit_in_source_order() {
    // simulationMotionSegments(simple), L13. The first plunge ends exactly
    // at the stock boundary, so only its travel fragment survives.
    let stream = [
        motion([2., 2., 10.], [2., 2., 0.], Entry),
        motion([2., 2., 0.], [3., 2., -1.], Entry),
        motion([3., 2., -1.], [4., 2., -1.], Cut),
        motion([4., 2., -1.], [4., 2., 10.], Travel),
    ];
    let full = [
        (0, motion([2., 2., 10.], [2., 2., 0.], Travel)),
        (1, stream[1]),
        (2, stream[2]),
        (3, stream[3]),
    ];
    // JS floors 3.9 to 3 before dispatch. The Rust boundary takes usize.
    for (limit, expected) in [
        (0, &full[..0]),
        (1, &full[1..2]),
        (2, &full[..2]),
        (3, &full[..3]),
        (4, &full[..]),
        (120, &full[..]),
    ] {
        let preview = sample(STOCK, stream.into_iter(), limit);
        assert_eq!((preview.count, preview.motion_count), (4, 4));
        assert_eq!(preview.segments.as_slice(), expected, "limit {limit}");
        assert_eq!(preview.segments.len() < preview.count, limit < 4);
    }
}

#[test]
fn sampled_crossings_keep_original_fragments_and_repeated_ordinals() {
    // Isolated analogues of AST-1565EA1EC46C, AST-8AA0D2FB27B1,
    // AST-87D8D5E6300F, AST-716CAC8109D5, AST-FBBB4154246C and
    // GRP-EB634D8CA613 / AST-591A32C9C625 (L83–88). These are separate
    // from the JS adaptive3d plan. The simple fixture has one path of nine
    // alternating LEFT/RIGHT points and pathRampEnds = [3].
    let safe = [-4., 5., 10.];
    let stream = [
        motion(safe, LEFT, Entry),
        motion(LEFT, RIGHT, Entry),
        motion(RIGHT, LEFT, Entry),
        motion(LEFT, RIGHT, Entry),
        motion(RIGHT, LEFT, Cut),
        motion(LEFT, RIGHT, Cut),
        motion(RIGHT, LEFT, Cut),
        motion(LEFT, RIGHT, Cut),
        motion(RIGHT, LEFT, Cut),
        motion(LEFT, safe, Travel),
    ];
    // Captured toolpathDisplay outputs and refs.indices in original order.
    let enter = motion(LO, HI, Entry);
    let reverse = motion(HI, LO, Cut);
    let forward = motion(LO, HI, Cut);
    let approaching = motion(safe, LEFT, Travel);
    let retract = motion(LEFT, safe, Travel);
    let eight = [
        (0, approaching),
        (1, enter),
        (3, enter),
        (4, reverse),
        (5, forward),
        (6, reverse),
        (8, reverse),
        (9, retract),
    ];
    let twelve = [
        (0, approaching),
        (1, enter),
        (2, motion(HI, LO, Entry)),
        (3, motion(LEFT, LO, Travel)),
        (3, enter),
        (4, reverse),
        (5, forward),
        (6, motion(RIGHT, HI, Travel)),
        (6, reverse),
        (7, forward),
        (8, reverse),
        (9, retract),
    ];
    let full = sample(STOCK, stream.into_iter(), 26);
    assert_eq!(
        (full.count, full.motion_count, full.segments.len()),
        (26, 10, 26)
    );
    assert_eq!(
        full.segments
            .iter()
            .map(|(index, _)| *index)
            .collect::<Vec<_>>(),
        [0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 8, 9]
    );
    for expected in [&eight[..], &twelve[..]] {
        let preview = sample(STOCK, stream.into_iter(), expected.len());
        assert_eq!((preview.count, preview.motion_count), (26, 10));
        assert_eq!(preview.segments.as_slice(), expected);
        assert!(preview
            .segments
            .iter()
            .all(|part| full.segments.contains(part)));
    }
}
