# Aurel design system

Aurel is a personal collection. The provisional mark uses three rising, page-like strokes to suggest an A. The third stroke closes the peak. All lettering is outlined so the SVG remains consistent at small sizes and in exports.

[Adaptive logo](../public/branding/logo.svg) · [White](../public/branding/logo-on-dark.svg) · [Black](../public/branding/logo-on-light.svg) · [White symbol](../public/branding/mark-on-dark.svg) · [Black symbol](../public/branding/mark.svg) · [Favicon](../public/favicon/favicon.svg)

Use the symbol alone below 88 px of available width. Give the mark at least a quarter of its width in clear space. Use one foreground color and retain the gaps between strokes.

## Color and surfaces

[CSS tokens](../public/branding/tokens.css) define the palette. System mode follows the device on new accounts. The default Aurel color theme uses neutral black for dark mode and white for light mode. Twelve themes provide independent light and dark values. Keep colored light out of the page background, navigation and controls. Let cover photography carry color. Reserve glass for small overlays and dialogs. The light theme preserves hierarchy and typography.

| Role | Dark | Light |
| --- | --- | --- |
| Primary | #FAFAFA | #111111 |
| Secondary | #B4B4B4 | #404040 |
| Accent | #D9D9D9 | #313131 |
| Canvas | #070707 | #FFFFFF |
| Sidebar and inputs | #101010 | #F7F7F7 |
| Card | #191919 | #F1F1F1 |
| Active row | #242424 | #E7E7E7 |
| Text | #F7F7F7 | #131313 |
| Secondary text | #A3A3A3 | #606060 |
| Hairline | #272727 | #E2E2E2 |
| Success | #B6E5C6 | #20683E |
| Warning | #F2D59D | #885614 |
| Error | #FF9999 | #AC2837 |
| Disabled | #727272 | #939393 |

Use a label and an icon alongside every status. Photos use a dark lower gradient and white text in both themes. Never put critical actions behind hover.

## Type and motion

| Type | Use | Size and weight | Line height |
| --- | --- | --- | --- |
| Manrope | Page title | 28–46 px, 660 | 1.2 |
| Manrope | Card title | 18–25 px, 660 | 1.2 |
| DM Sans | Body, controls, notes | 14–16 px, 450–600 | 1.5 |
| IBM Plex Mono | Section labels, counts, shortcuts | 11–12 px, 500 | 1.3–1.5 |

All typefaces are served locally with licenses alongside the [fonts](../public/branding/fonts). Allow system fallbacks for glyphs outside the Latin subsets.

Use a 4 px base, 16–24 px grid gaps, 10 px control corners, 16 px card corners and 22 px dialog corners. The grid changes at 640, 1180 and 1650 px. Navigation becomes a drawer at 960 px. Use 150 ms for button feedback and 260 ms for panels. Framer Motion handles tab selection, preview entrances and progress. Respect reduced motion and keep focused controls outlined. Hide scrollbars on modal contents and menus, retaining keyboard, touch and wheel navigation. The document scrollbar remains stable behind the dialog.

## Product direction

The list is the main view. Filters and search sit above the collection. A small progress bar stays in the sidebar. The dashboard includes recent activity, priorities, upcoming dates and category totals. Use the same neutral shell for sign-in, capture, completed memories and settings. Keep the full content width available for photography, long notes and video.
