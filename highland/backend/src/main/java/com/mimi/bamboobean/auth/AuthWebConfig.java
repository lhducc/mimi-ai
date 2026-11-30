package com.mimi.bamboobean.auth;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Dang ky AuthInterceptor (tach khoi WebConfig de tranh vong phu thuoc voi bean Clock). */
@Configuration
public class AuthWebConfig implements WebMvcConfigurer {

    private final AuthInterceptor interceptor;

    public AuthWebConfig(AuthInterceptor interceptor) {
        this.interceptor = interceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(interceptor).addPathPatterns("/api/**");
    }
}
