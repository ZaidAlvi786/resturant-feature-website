# Reference analysis

Three videos, sampled at 24 frames each with FFmpeg (30 December 2026). References guide the direction; nothing is copied.

## 1. Food ordering app concept (mobile, 10s)
- **Observed:** light grey canvas, white rounded cards in two columns, cut-out dishes, category chips with small images, one dark offer banner, a playful hand pulling the screen to refresh.
- **Type and colour:** clean sans, near-black on off-white, amber rating stars.
- **Adopted:** mobile grid, image chips, offer banner, generous spacing.
- **Not adopted:** the pull-to-refresh character (brand-specific, and it fights the browser's own gesture).

## 2. Ramen "build your bowl" site (desktop, 14s)
- **Observed:** dark wood, large serif headings, numbered steps, ingredient tiles on the left, bowl in the centre filling as items drop in, a paper kitchen ticket with running total, broth poured from a jug.
- **Adopted:** three-column builder, stepped choices, kitchen ticket, drop animation.
- **Later:** pour animation, drag and drop (tap works on every device).

## 3. Pizza builder (phone, 34s)
- **Observed:** deep navy, serif heading with an orange word, size switch, live pizza, category tabs with count badges, round ingredient thumbnails, sticky price button showing each price change.
- **Adopted:** size switch, count badges, thumbnails, sticky priced button, preview above choices.
- **Later:** half-and-half topping placement, amount levels (light, regular, extra).

## Combined direction
One **live composer** for any layered dish, on mobile and desktop, inside a brand theme per restaurant.

| Component need | Where |
|---|---|
| Chips with imagery, dish card, item sheet | `components/menu` |
| Composer, ticket, layered artwork | `components/menu/Builder`, `components/art` |
| Cart drawer and bar | `components/cart` |

## Adding references
Add a section here, list what changes, then adjust theme tokens, artwork or components. Data model and routes should not need to change.
