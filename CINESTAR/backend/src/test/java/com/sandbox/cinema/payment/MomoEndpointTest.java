package com.sandbox.cinema.payment;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class MomoEndpointTest {
    @ParameterizedTest
    @CsvSource({"https://test-payment.momo.vn,true", "http://127.0.0.1:9000/x,true", "https://payment.momo.vn,false", "http://test-payment.momo.vn,false",
            "https://evil.example/test-payment.momo.vn,false", "https://test-payment.momo.vn.evil.example,false", "https://test-payment.momo.vn@evil.example,false",
            "not a url,false"})
    void onlyTheTestHostOrALoopbackStub(String endpoint, boolean ok) { assertThat(MomoService.isTestEndpoint(endpoint)).isEqualTo(ok); }
}
