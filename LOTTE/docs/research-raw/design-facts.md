# LOTTE Cinema VN – measured design facts

Measured 2026-11-25 with `getComputedStyle` / `getBoundingClientRect` on https://www.lottecinemavn.com/LCHS/index.aspx (desktop pane). Values are what the browser reported; nothing guessed is marked as measured.

## Colors
| Token | Value | Source element |
|---|---|---|
| Brand red (CTA) | `#EE1C25` rgb(238,28,37) | `a.btn_Ticketing` "Mua vé ngay" background – only element using it on home |
| Body text | `#555555` | `body`, `#container`, headings |
| Secondary text | `#666666` | buttons, misc text |
| Muted text | `#777777` | misc |
| Near-black (dark panels/text) | `#1A1917` | 28 elements (key visual / dark blocks) |
| Dark | `#231F20` | 6 elements |
| Gold/brown accent | `#6F6247` | 4 elements (event/box office area) |
| Cream | `#EFEBDB` | 1 element background |
| Charcoal | `#2A2E33`, `#444644` | single elements |
| Page background | `#FFFFFF` | `#container` |

Logo/brand art uses red; many decorative headings are images (e.g. `h2_boxoffice.png` 201×15), so colors there were not measured.

## Typography
- Font family: `Arial, Helvetica, "sans-serif"` (body); no webfont loaded.
- Body: 12px / 400, color #555.
- GNB menu links (e.g. "MUA VÉ"): 16px / 400, #555.
- h2: 18px / 700. h3: ~14px / 700. h1 = logo (font-size 0, image replacement, 980×73).

## Layout
- Content width: 980px fixed (`#container`, `.header`, `.mKeyVi`). No max-width fluid container.
- Header block height: 180px (utility bar + logo row + GNB).
- Key visual area: 665px tall; slide images 1115×645 (aspect ≈ 1.73 : 1, ~16:9.3).
- Ad banner top: 640×73 image.
- Poster: natural 528×754, displayed 188×274 → aspect ≈ 0.70 (≈ 2:2.86, close to 27:39 / 0.7).
- Border radius: buttons and cards measured `0px` (square corners).

## Breakpoints
The desktop site is fixed-width (980px) with no responsive CSS observed; at narrower widths it does not reflow. A separate mobile experience / native app (QR in header) is promoted instead. 1440/1024/768/390 resize measurements were not performed individually because layout width stayed 980px.
