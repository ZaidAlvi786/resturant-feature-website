# Design system

## Theming
Each restaurant sets `bg, surface, ink, muted, line, accent, accentInk`, a heading font (Fraunces, Bricolage Grotesque or Inter) and a corner radius (2, 10 or 20px) in Settings. They become CSS variables used by Tailwind tokens (`bg-surface`, `text-accent`, `rounded-card`). Body text is Inter. Check contrast when choosing colours: it is not validated automatically.

## Components
`.btn` (`-primary`, `-ghost`, `-sm`), `.card`, `.field`, `.label`, `.h-display`, `.eyebrow` in `globals.css`. Touch targets are 44px (36px for compact admin actions). The admin uses a fixed neutral palette so it reads the same for every brand.

## Motion
Purposeful only: hero settles and turns on scroll, ingredients drop onto the dish, category chip slides, cards reflow on filter, cart drawer, ticket lines, status changes, new kitchen tickets. Reduced-motion preference is respected.

## Responsive
Customer screens are designed for 375px first: two-column menu, bottom sheet item view, bottom action bar, preview above choices in the builder. Admin collapses its sidebar to a scrolling top bar.

## Imagery
Original vector illustrations ship as placeholders. Commission real photography for each client and upload it in Menu and Settings.
