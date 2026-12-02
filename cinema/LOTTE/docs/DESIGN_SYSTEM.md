# Design system (from the public reference site, measured 2026-11-25)

Raw measurements: `docs/research-raw/design-facts.md` (getComputedStyle on the public home page). Page and flow audit: `docs/research-raw/website-audit.md`.

| Token | Value | Where it is used |
|---|---|---|
| `--color-signal` | #EE1C25 | Primary CTA, active nav, selected chips and seats |
| `--color-fg` | #1A1917 | Headings, dark hero, quick-booking bar, footer |
| `--color-body` / `--color-mute` | #555 / #777 | Body and secondary text |
| `--color-gold` / `--color-cream` | #6F6247 / #EFEBDB | Accents, F&B icon tiles |
| Font | Arial, Helvetica | Reference loads no webfont |
| Radius | 0 (fields 2px) | Reference buttons and cards are square |
| `--container` | 980px | Reference content width |
| Poster ratio | 2:3 | Reference measures ≈0.70 |

Files: `frontend/src/styles/tokens.css`, `theme.css` (base layer), `components.css` (btn-signal, btn-ghost, card, chip, field, section-title).

Where LOTTE deviates from the reference, and why:
- **Responsive layout:** the reference site is fixed at 980px and doesn't reflow. LOTTE keeps the 980px container but reflows down to 360px, as the brief requires.
- **No official assets:** no logo, banners or posters are used. The wordmark is plain text with a "Research Sandbox" tag, and a yellow sandbox bar sits on every page.
- **No reference measurements for the map, seat map or booking steps:** those steps are behind login on the reference site, so these components keep NEMA's interaction design, restyled with the tokens above.
