# Báo Cáo Khả Năng Tiếp Cận (Accessibility Report — axe-core WCAG 2.1 AA)

Chạy trực tiếp `axe-core` (bộ luật `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) trên 1440×900 và 390×844 cho toàn bộ 77 route.

| Ứng dụng | Tổng vi phạm axe (Before → After) | Mức giảm |
|---|---|---|
| **LOTTE Cinema** | 132 → **71** | **-46%** |
| **LUMIO Cinema** | 53 → **19** | **-64%** |
| **NEMA Cinema** | 5 → **0** | **-100%** |

## Chi tiết theo từng ứng dụng (After)

### LOTTE Cinema
- `serious:label-content-name-mismatch` (62 views): Elements must have their visible text as part of their accessible name — mẫu: `/@1440x900` (`.items-baseline`), `/@390x844` (`.items-baseline`), `/cinemas@1440x900` (`.items-baseline`)
- `serious:color-contrast` (9 views): Elements must meet minimum color contrast ratio thresholds — mẫu: `/cinemas@390x844` (`article[data-cilt-card="1"] > .text-\[11px\].flex-wrap.mt-2 > .border-ok\/40.px-2.py-0\.5:nth-child(1)`), `/my-tickets@1440x900` (`article:nth-child(1) > .min-w-0.flex-1.text-sm > .flex-wrap.gap-2.items-center > .bg-ok\/15.text-ok.border-ok\/40`), `/my-tickets@390x844` (`article:nth-child(1) > .min-w-0.flex-1.text-sm > .flex-wrap.gap-2.items-center > .bg-ok\/15.text-ok.border-ok\/40`)

### LUMIO Cinema
- `serious:color-contrast` (18 views): Elements must meet minimum color contrast ratio thresholds — mẫu: `/@1440x900` (`.bg-warn`), `/@390x844` (`.bg-warn`), `/cinemas@1440x900` (`.mb-2`)
- `serious:scrollable-region-focusable` (1 views): Scrollable region must have keyboard access — mẫu: `/admin/vouchers@390x844` (`.card`)

### NEMA Cinema
- **0 vi phạm WCAG 2.1 AA** trên toàn bộ 20 route!
