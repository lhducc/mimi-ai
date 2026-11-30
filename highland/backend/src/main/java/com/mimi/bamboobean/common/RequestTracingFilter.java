package com.mimi.bamboobean.common;

import java.io.IOException;
import java.util.UUID;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Gắn request_id / session_id vào log (MDC) và ghi một dòng log cho mỗi request API.
 * Không log body, header xác thực hay thông tin cá nhân.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestTracingFilter extends OncePerRequestFilter {

    public static final String MDC_REQUEST_ID = "request_id";
    public static final String MDC_SESSION_ID = "session_id";
    public static final String HEADER_REQUEST_ID = "X-Request-Id";
    public static final String HEADER_SESSION_ID = "X-Session-Id";

    private static final Logger log = LoggerFactory.getLogger("api.access");
    private static final Pattern SAFE_ID = Pattern.compile("^[A-Za-z0-9._:-]{1,128}$");

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String requestId = safe(request.getHeader(HEADER_REQUEST_ID));
        if (requestId == null) {
            requestId = UUID.randomUUID().toString();
        }
        String sessionId = safe(request.getHeader(HEADER_SESSION_ID));

        MDC.put(MDC_REQUEST_ID, requestId);
        if (sessionId != null) {
            MDC.put(MDC_SESSION_ID, sessionId);
        }
        response.setHeader(HEADER_REQUEST_ID, requestId);

        long start = System.nanoTime();
        try {
            chain.doFilter(request, response);
        } finally {
            if (request.getRequestURI().startsWith("/api/")) {
                long durationMs = (System.nanoTime() - start) / 1_000_000;
                log.info("method={} path={} status={} duration_ms={}", request.getMethod(), request.getRequestURI(),
                        response.getStatus(), durationMs);
            }
            MDC.clear();
        }
    }

    private static String safe(String value) {
        return value != null && SAFE_ID.matcher(value).matches() ? value : null;
    }
}
