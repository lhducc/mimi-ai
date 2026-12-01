# Cinema location — address sources

CINESTAR is a fictional sandbox brand. Each CINESTAR cinema is **placed at a real public venue as a simulated
location**; CINESTAR does not operate at these places. The UI says so on the cinema finder page and in each
cinema description ("Vị trí mô phỏng tại …").

Coordinates are those of the OpenStreetMap object listed below, looked up on 2026-11-25 through the
OSM-based Photon geocoder (`photon.komoot.io`). Nominatim itself was not reachable from the development
environment (DNS failure), so Photon (which serves the same OSM objects) was used. House numbers missing
from OSM were taken only from the public sources named; where no source gave one, none was added.

| Cinema (slug) | Venue | Address stored | Lat, Lng | OSM object | Extra address source |
|---|---|---|---|---|---|
| cinestar-campus | Nhà Văn hóa Sinh viên | Nhà Văn hóa Sinh viên, 6 Lưu Hữu Phước, Đông Hòa, TP. Hồ Chí Minh | 10.875167, 106.800719 | [way/717915808](https://www.openstreetmap.org/way/717915808) | house number in OSM |
| cinestar-riverside | SC VivoCity | SC VivoCity, 1058 Nguyễn Văn Linh, Tân Hưng, TP. Hồ Chí Minh | 10.729942, 106.703388 | [way/362000989](https://www.openstreetmap.org/way/362000989) | [Mapletree SC VivoCity](https://mapletreelogisticstrust.com/All-Properties/MIPL/Vietnam/SC-VivoCity), [mia.vn](https://mia.vn/cam-nang-du-lich/sc-vivo-city-quan-7-12307) |
| cinestar-quang-trung | Emart Gò Vấp | Emart Gò Vấp, Đường Phan Văn Trị, An Nhơn, TP. Hồ Chí Minh | 10.823562, 106.693582 | [way/504577451](https://www.openstreetmap.org/way/504577451) | no verified house number → omitted |
| cinestar-thu-duc | Vincom Plaza Thủ Đức | Vincom Plaza Thủ Đức, 216 Võ Văn Ngân, Thủ Đức, TP. Hồ Chí Minh | 10.849866, 106.765177 | [way/367930334](https://www.openstreetmap.org/way/367930334) | house number in OSM |
| cinestar-hai-ba-trung | Vincom Center Bà Triệu | Vincom Center Bà Triệu, 191 Bà Triệu, Hai Bà Trưng, Hà Nội | 21.011189, 105.849471 | [relation/11534793](https://www.openstreetmap.org/relation/11534793) | house number in OSM; [mia.vn](https://mia.vn/cam-nang-du-lich/vincom-center-ba-trieu-17879) |
| cinestar-da-nang | Vincom Plaza Ngô Quyền | Vincom Plaza, 910A Ngô Quyền, An Hải, Đà Nẵng | 16.071360, 108.230259 | [way/693393717](https://www.openstreetmap.org/way/693393717) | house number in OSM; [mia.vn](https://mia.vn/cam-nang-du-lich/vincom-plaza-da-nang-18988) |
| cinestar-can-tho | Vincom Plaza Xuân Khánh | Vincom Plaza Xuân Khánh, 209 Đường 30 Tháng 4, Ninh Kiều, Cần Thơ | 10.024474, 105.774745 | [way/455051190](https://www.openstreetmap.org/way/455051190) | [Expedia place page](https://www.expedia.com/cn/Vincom-Plaza-Xuan-Khanh-Ninh-Kieu.d553248635921054408.Place-To-Visit), [MoMo cinema page](https://www.momo.vn/cinema/rap/cgv/cgv-vincom-xuan-khanh-14) |
| cinestar-vung-tau (inactive) | Lotte Mart Vũng Tàu | Lotte Mart Vũng Tàu, Đường 3 Tháng 2, Tam Thắng, Vũng Tàu | 10.350373, 107.094003 | [way/314386465](https://www.openstreetmap.org/way/314386465) | no verified house number → omitted |

Notes and limits

- Ward/city names follow the OSM tags at lookup time (post-2025 administrative names such as Tân Hưng,
  An Nhơn, Đông Hòa). Sources disagree on some (e.g. Campus is tagged both Bình Dương and TP. Hồ Chí Minh);
  the stored city is TP. Hồ Chí Minh after the 2025 merger.
- Coordinates are a point on the venue polygon returned by the geocoder, not a specific entrance.
- Not checked by a human against imagery. Admins can correct a location in **Admin → Rạp** (map picker),
  which sets `location_updated_at` and keeps "verified" only when they tick it.
- © OpenStreetMap contributors, ODbL.

## Re-verification 2026-11-25 (v2)

All 8 cinemas re-checked live through the backend geocoding proxy (Photon): each query returned the same OSM
object as recorded above (way/717915808, way/362000989, way/504577451, way/367930334, relation/11534793,
way/693393717, way/455051190, way/314386465) with a **0 m** difference. Coordinates were not changed.
