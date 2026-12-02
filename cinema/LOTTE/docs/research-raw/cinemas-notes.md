# cinemas.json notes

- 43 LOTTE Cinema locations, taken on 2026-11-25 from the official site's "RẠP CHIẾU PHIM" mega menu and each public Cinema-Detail page (cinemaID 8001–8050). The address text is copied as the site shows it.
- The addresses already follow Vietnam's 2025 administrative merger (e.g. Bắc Giang → Tỉnh Bắc Ninh, Vũng Tàu/Bình Dương → TP Hồ Chí Minh, Phan Thiết → Lâm Đồng). `province` is the province named in the address. `district` holds the ward (phường) named on the site, because districts no longer exist.
- **Coordinates: BLOCKED.** Nominatim could not be reached from this environment (DNS ENOTFOUND from the shell and WebFetch; the browser pane refused navigation). Every lat/lng is null with coordStatus UNVERIFIED. No coordinates were invented. The planned queries (mall name + city) are in the geocode script used for this run and can be re-run where network access is allowed.
- cinemas-source-raw.json is the raw [id, name, address] scrape.
- Screen and seat counts are also shown on the detail pages (e.g. Cantavil has 8 screens and 1,043 seats) but were not stored.
