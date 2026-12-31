//! Worker scheduling at the first shank contact. No forced delay in
//! production. This test injects only the host budget outcome and ticks.
use super::*;

fn resumed() -> (DetailPlayer, DetailSeek, DetailPlayback) {
    let (mut p, mut c, mut s) = setup();
    c.seek(&mut s, 60.).unwrap();
    assert!(c.paused());
    p.resume_contact(&mut c).unwrap();
    p.frame(&mut c, &mut s, 60., 100., 1.).unwrap();
    (p, c, s)
}

#[test]
fn retry_keeps_the_original_target_and_matches_immediate_contact() {
    let (mut p, mut c, mut s) = resumed();
    let (mut other, mut reference, mut stock) = resumed();
    let saved = (
        c.time(),
        c.index(),
        c.position(),
        s.material().revision(),
        s.material().removed(),
    );
    let heights = s.material().heights().to_vec();
    let target = c.time() + 0.02;
    for now in [120., 160.] {
        assert_eq!(p.cursor_yielded(&mut c, 60., now, 1.), Ok(false));
        assert_eq!(p.last_ms(), now);
        assert_eq!(p.target(), target);
        assert!(p.playing() && p.updating_material() && c.acknowledged() && !c.paused());
        assert_eq!(
            (
                c.time(),
                c.index(),
                c.position(),
                s.material().revision(),
                s.material().removed()
            ),
            saved
        );
        assert!(heights == s.material().heights());
    }
    let reached = other
        .frame(&mut reference, &mut stock, 60., 120., 1.)
        .unwrap();
    assert_eq!(p.frame(&mut c, &mut s, 60., 200., 1.), Ok(reached));
    assert!(!p.updating_material() && !p.playing() && c.paused() && !c.acknowledged());
    assert_eq!((p.target(), p.last_ms()), (c.time(), 0.));
    assert_eq!(
        (c.time(), c.index(), c.position()),
        (reference.time(), reference.index(), reference.position())
    );
    assert_eq!(
        c.contact().unwrap().fraction,
        reference.contact().unwrap().fraction
    );
    assert_eq!(s.material().revision(), stock.material().revision());
    assert_eq!(s.material().removed(), stock.material().removed());
    assert!(s.material().heights() == stock.material().heights());
}

#[test]
fn pause_and_reset_discard_the_pending_sweep() {
    for reset in [false, true] {
        let (mut p, mut c, mut s) = resumed();
        p.cursor_yielded(&mut c, 60., 120., 1.).unwrap();
        assert!(p.updating_material());
        if reset {
            c.reset(&mut s);
        }
        p.pause(&c);
        let before = (c.time(), c.position(), s.material().revision());
        let heights = s.material().heights().to_vec();
        assert_eq!(p.frame(&mut c, &mut s, 60., 900., 1.), Ok(true));
        assert_eq!(p.target(), c.time());
        assert!(!p.updating_material() && !p.playing());
        assert_eq!((c.time(), c.position(), s.material().revision()), before);
        assert!(heights == s.material().heights());
    }
}

#[test]
fn an_uncovered_target_is_refused_even_before_the_worker_is_ready() {
    let (mut p, mut c, mut s) = resumed();
    let before = s.material().heights().to_vec();
    assert_eq!(
        p.cursor_yielded(&mut c, 60., 250., 200.),
        Err(PlayError::Seek(SeekError::OutsidePrefix))
    );
    assert!(!p.updating_material() && !p.playing());
    assert_eq!(
        p.frame(&mut c, &mut s, 60., 270., 1.),
        Err(PlayError::Failed)
    );
    assert!(before == s.material().heights());
}
