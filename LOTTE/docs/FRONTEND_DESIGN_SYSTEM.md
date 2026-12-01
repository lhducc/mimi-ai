# Frontend design system

Tokens (`frontend/src/index.css`, `@theme`): ink-950…700 navy surfaces, `line` #343b70, `violet` #6b3fd4, `indigo` #3b52d6,
`signal` #f6e04b (CTA, active tab, selection), status ok/bad/warn. Fonts: Anton (display, uppercase condensed), Josefin Sans (body),
both SIL OFL.

Utilities: `btn-signal`, `btn-violet`, `btn-ghost`, `field`, `label`, `card`, `.display`, `.hero-gradient`.

Rules:
- Public pages use a 1200 px container, matching the reference. Admin uses a 1400 px sidebar shell with the same tokens and dense tables.
- Seats: standard = white outline, VIP = lilac, couple = pink and 2 columns wide, selected = yellow fill, held by others = hatched,
  own hold = indigo, sold = dim. Each seat is a native button with an aria-label (seat, type, price, state).
- Focus ring: 2 px yellow outline. States: `Loading`, `ErrorBox` with retry, `Empty`, status badges.
- Motion: hover lifts and colour transitions only, disabled under `prefers-reduced-motion`.
- Summary/CTA panels sit beside or after the seat map and forms; nothing sticky covers them.
