# Design System

## Brand
MasterShubhamVerma — "Art. Craft. Living." Luxury editorial, generous whitespace, no fake stats/reviews.

## Colours
Ivory `#F2E9DD`, Charcoal Brown `#30251F`, Antique Gold `#B58A55`, White `#FFFFFF`, Background `#FAF8F5`.

## Typography
Headings Playfair Display, body Inter, buttons Inter Medium.

## Spacing & layout
8px scale, container max 1200px, section padding 80–112px desktop / 56px mobile.

## Components
- Buttons: `btn-gold` (filled gold), `btn-outline`; 44px min touch height.
- Forms: bottom-border inputs, visible labels, inline errors.
- Navigation: sticky, blurred ivory background, mobile drawer.
- Cards: square image, serif title, hairline border, subtle hover lift.
- Modals: centered, dimmed backdrop, Esc closes.

## Breakpoints
Tailwind defaults: sm 640, md 768, lg 1024, xl 1280.

## Admin
Separate neutral dark-sidebar UI, charcoal + gold accent, tables with filters, toasts, confirm dialogs.

## Animation
Framer Motion fade/slide ≤ 600ms; respect `prefers-reduced-motion`.

## Accessibility
Semantic landmarks, alt text, focus rings, AA contrast, keyboard-closable modals/lightbox.

Admin table headers use stone-600 on light backgrounds for contrast (no design change in the audit).
