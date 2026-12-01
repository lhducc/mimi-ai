package com.sandbox.cinema;

import static org.assertj.core.api.Assertions.*;

import com.sandbox.cinema.cinema.Geo;
import com.sandbox.cinema.common.ApiException;
import org.junit.jupiter.api.Test;

class GeoTest {
    @Test
    void haversineMatchesKnownDistances() {
        assertThat(Geo.haversineKm(10.0, 106.0, 10.0, 106.0)).isZero();
        // 1 degree of latitude ≈ 111.195 km with the mean Earth radius
        assertThat(Geo.haversineKm(0, 0, 1, 0)).isCloseTo(111.195, within(0.01));
        // Hà Nội (Vincom Bà Triệu) → TP.HCM (SC VivoCity): ~1,140 km straight line
        assertThat(Geo.haversineKm(21.011189, 105.849471, 10.729942, 106.703388)).isCloseTo(1146.0, within(5.0));
        // symmetric
        assertThat(Geo.haversineKm(10.8, 106.7, 16.07, 108.23)).isCloseTo(Geo.haversineKm(16.07, 108.23, 10.8, 106.7), within(1e-9));
    }

    @Test
    void rejectsInvalidCoordinates() {
        assertThatThrownBy(() -> Geo.validate(91.0, 0.0)).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> Geo.validate(0.0, 181.0)).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> Geo.validate(Double.NaN, 0.0)).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> Geo.validate(null, 0.0)).isInstanceOf(ApiException.class);
        assertThatCode(() -> Geo.validate(-90.0, 180.0)).doesNotThrowAnyException();
    }

    @Test
    void foldsVietnameseForSearch() {
        assertThat(Geo.fold("Thủ Đức")).isEqualTo("thu duc");
        assertThat(Geo.fold("  ĐÀ NẴNG ")).isEqualTo("da nang");
    }
}
