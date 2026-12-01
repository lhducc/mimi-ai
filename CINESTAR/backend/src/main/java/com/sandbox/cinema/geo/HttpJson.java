package com.sandbox.cinema.geo;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sandbox.cinema.geo.GeoProviders.ProviderException;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;

/** Minimal JSON GET with a hard timeout. Never logs URLs (they may contain coordinates). */
final class HttpJson {
    private final HttpClient http;
    private final ObjectMapper json;
    private final Duration timeout;
    private final String userAgent;

    HttpJson(ObjectMapper json, Duration timeout, String userAgent) {
        this.json = json; this.timeout = timeout; this.userAgent = userAgent;
        this.http = HttpClient.newBuilder().connectTimeout(timeout).followRedirects(HttpClient.Redirect.NEVER).build();
    }

    JsonNode get(URI uri) throws ProviderException {
        HttpRequest req = HttpRequest.newBuilder(uri).timeout(timeout).header("User-Agent", userAgent)
                .header("Accept", "application/json").GET().build();
        try {
            HttpResponse<byte[]> res = http.send(req, HttpResponse.BodyHandlers.ofByteArray());
            if (res.statusCode() == 429) throw new ProviderException("provider rate limited", false);
            if (res.statusCode() >= 400 && res.statusCode() != 400) throw new ProviderException("provider status " + res.statusCode(), false);
            if (res.body().length > 5_000_000) throw new ProviderException("provider response too large", false);
            return json.readTree(res.body());
        } catch (HttpTimeoutException e) {
            throw new ProviderException("provider timeout", true);
        } catch (IOException e) {
            throw new ProviderException("provider unreachable or invalid response", false);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ProviderException("interrupted", false);
        }
    }
}
