//! Workspace CSS dimensions for the current XYZ draft, in scroll-port coordinates.
//! Rows keep the same IDs, interaction handlers and order on both form factors.
#[derive(Clone, Copy, Debug, Default)]
pub(super) struct Layout {
    pub tablet: bool,
    pub empty: bool,
    pub extra: f32,
    pub unit: oficina_parity::editor::detail_readout::display_unit::DisplayUnit,
}
impl Layout {
    pub fn size(self, classic: f32, tablet: f32) -> f32 {
        if self.tablet {
            tablet
        } else {
            classic
        }
    }
    pub fn padding(self) -> f32 {
        self.size(15., 12.)
    }
    pub fn inset(self) -> f32 {
        self.padding() + 13.
    }
    pub fn control(self) -> f32 {
        self.size(37., 44.)
    }
    pub fn card_top(self) -> f32 {
        if self.empty {
            // No sim-safety group between the machine and the surface card.
            self.size(222., 258.)
        } else {
            self.extra + self.size(349.171875, 421.765625)
        }
    }
    pub fn lighting(self) -> f32 {
        if self.empty {
            // No assembly-region row. The generic sim-detail occupies two lines.
            self.size(527., 584.)
        } else {
            self.extra + self.size(724.171875, 839.765625)
        }
    }
    pub fn card_bottom(self, open: bool) -> f32 {
        self.lighting()
            + self.size(27., 57.)
            + if open {
                self.size(262.1875, 302.1875)
            } else {
                0.
            }
    }
    pub fn scroll_height(self, open: bool) -> f32 {
        // Selected operations, end, scope note and final padding.
        let buttons = 16. + self.control() * 2. + 9.;
        (self.card_bottom(open) + buttons + 10. + self.size(81., 94.5) + self.padding()).round()
    }
}
