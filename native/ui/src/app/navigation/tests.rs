//! Actual egui input on the shared components, independent of application data.
use super::*;
use egui::{pos2, Theme};
use egui_kittest::{kittest::Queryable, Harness};

#[derive(Default)]
struct Tree {
    nav: Navigation,
    blocked: bool,
    commands: Vec<u64>,
}

fn tree(ui: &mut Ui, tree: &mut Tree) {
    let row = ui.put(
        Rect::from_min_size(pos2(302., 214.), vec2(140., 44.)),
        Button::new("Faceamento"),
    );
    tree.nav.row(&row, 17, !tree.blocked, false);
    if let Some(id) = tree.nav.show(ui.ctx(), Language::Pt) {
        tree.commands.push(id);
    }
}

#[test]
fn keyboard_and_pointer_at_screen_edge_restore_the_operation_anchor() {
    for theme in [Theme::Dark, Theme::Light] {
        let mut h = Harness::builder()
            .with_context_setup(|ctx| {
                let dir =
                    std::path::PathBuf::from(std::env::var_os("WINDIR").unwrap()).join("Fonts");
                crate::host_fonts::fonts_with_symbols(
                    ctx,
                    std::fs::read(dir.join("segoeui.ttf")).unwrap(),
                    std::fs::read(dir.join("segoeuib.ttf")).unwrap(),
                    None,
                    None,
                    Some(std::fs::read(dir.join("seguisym.ttf")).unwrap()),
                );
            })
            .with_theme(theme)
            .with_size(vec2(448., 266.))
            .build_ui_state(tree, Tree::default());
        h.get_by_label("Faceamento").focus();
        h.run_steps(3);
        h.key_press_modifiers(Modifiers::SHIFT, Key::F10);
        h.run_steps(6);
        let r = h.state().nav.menu_rect().unwrap();
        assert!(r.left() >= 4. && r.right() <= 444.);
        assert!(r.top() >= 4. && r.bottom() <= 262.);
        for key in [Key::End, Key::ArrowUp, Key::Home, Key::ArrowDown] {
            h.key_press(key);
            h.run_steps(3);
            assert!(h.get_by_label("Atualizar percurso").is_focused());
        }
        h.key_press(Key::Escape);
        h.run_steps(4);
        assert!(!h.state().nav.open());
        assert!(h.get_by_label("Faceamento").is_focused());
        h.key_press(Key::Menu);
        h.run_steps(6);
        h.state_mut().blocked = true;
        h.run_steps(3);
        h.key_press(Key::Enter);
        h.run_steps(4);
        assert!(h.state().commands.is_empty());
        assert!(h.state().nav.open());
        h.key_press(Key::Tab);
        h.run_steps(4);
        assert!(!h.state().nav.open());
        h.state_mut().blocked = false;
        h.get_by_label("Faceamento").click_secondary();
        h.run_steps(6);
        h.get_by_label("Atualizar percurso").click();
        h.run_steps(4);
        assert_eq!(h.state().commands, [17]);
        assert!(!h.state().nav.open());
    }
}

#[test]
fn workbench_navigation_cannot_reinterpret_stored_operations() {
    let mut h = Harness::builder()
        .with_context_setup(|ctx| {
            let dir = std::path::PathBuf::from(std::env::var_os("WINDIR").unwrap()).join("Fonts");
            crate::host_fonts::fonts_with_symbols(
                ctx,
                std::fs::read(dir.join("segoeui.ttf")).unwrap(),
                std::fs::read(dir.join("segoeuib.ttf")).unwrap(),
                None,
                None,
                Some(std::fs::read(dir.join("seguisym.ttf")).unwrap()),
            );
        })
        .with_size(vec2(768., 1024.))
        .build_ui_state(
            |ui, s: &mut (Navigation, bool, bool)| s.2 = s.0.modes(ui, Language::Pt, s.1),
            (Navigation::default(), false, false),
        );
    assert!(h.state().2);
    h.get_by_label("3 eixos").click();
    h.run_steps(6);
    h.key_press(Key::ArrowDown);
    h.run_steps(3);
    assert!(h.get_by_label("4 eixos indexado").is_focused());
    h.key_press(Key::Enter);
    h.run_steps(5);
    assert!(!h.state().2);
    h.get_by_label("4 eixos indexado · Indisponível").click();
    h.run_steps(6);
    h.get_by_label("4 eixos rotativo").click();
    h.run_steps(5);
    assert!(!h.state().2);
    h.get_by_label("4 eixos rotativo · Indisponível").click();
    h.run_steps(6);
    h.get_by_label("3 eixos").click();
    h.run_steps(5);
    assert!(h.state().2);
    h.state_mut().1 = true;
    h.get_by_label("3 eixos").click();
    h.run_steps(6);
    h.get_by_label("4 eixos indexado").click();
    h.run_steps(4);
    assert!(h.state().2);
    h.key_press(Key::Escape);
    h.run_steps(4);
    assert!(h.get_by_label("3 eixos").is_focused());
}

#[derive(Default)]
struct Tablet {
    nav: Navigation,
    busy: bool,
    coarse: bool,
    active: bool,
    commands: Vec<&'static str>,
}

#[test]
fn tablet_shortcuts_dispatch_only_the_live_source_and_follow_layout_changes() {
    let mut h = Harness::builder()
        .with_context_setup(|ctx| {
            let dir = std::path::PathBuf::from(std::env::var_os("WINDIR").unwrap()).join("Fonts");
            crate::host_fonts::fonts_with_symbols(
                ctx,
                std::fs::read(dir.join("segoeui.ttf")).unwrap(),
                std::fs::read(dir.join("segoeuib.ttf")).unwrap(),
                None,
                None,
                Some(std::fs::read(dir.join("seguisym.ttf")).unwrap()),
            );
        })
        .with_size(vec2(1024., 768.))
        .build_ui_state(
            |ui, s: &mut Tablet| {
                s.active = s.nav.tablet(ui.ctx(), s.coarse);
                if s.active {
                    ui.horizontal(|ui| {
                        let source = [("face", "Faceamento", !s.busy)];
                        if let Some(id) = s.nav.shortcuts(ui, Language::Pt, &source) {
                            s.commands.push(id);
                        }
                    });
                }
            },
            Tablet::default(),
        );
    assert!(!h.state().active);
    h.state_mut().coarse = true;
    h.run_steps(4);
    h.get_by_label("Atalhos").click();
    h.run_steps(6);
    h.get_by_label("+ Faceamento").click();
    h.run_steps(6);
    h.get_by_label("Concluir").click();
    h.run_steps(5);
    assert!(h.get_by_label("Atalhos").is_focused());
    h.get_by_label("Faceamento").click();
    h.run_steps(4);
    assert_eq!(h.state().commands, ["face"]);
    h.state_mut().busy = true;
    h.run_steps(3);
    h.get_by_label("Faceamento").click();
    h.run_steps(4);
    assert_eq!(h.state().commands, ["face"]);
    h.get_by_label("Atalhos").click();
    h.run_steps(6);
    h.get_by_label("− Faceamento").click();
    h.run_steps(6);
    h.key_press(Key::Escape);
    h.run_steps(5);
    assert!(h.query_by_label("Faceamento").is_none());
    h.state_mut().coarse = false;
    h.set_size(vec2(1024., 512.));
    h.run_steps(4);
    assert!(h.state().active);
    h.state_mut().nav.preference = Preference::Classic;
    h.run_steps(4);
    assert!(!h.state().active);
    h.set_size(vec2(1440., 900.));
    h.state_mut().nav.preference = Preference::Tablet;
    h.run_steps(4);
    assert!(h.state().active);
}
