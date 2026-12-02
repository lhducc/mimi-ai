package com.mimi.highlands.config;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final SandboxProperties props;

    public WebConfig(SandboxProperties props) {
        this.props = props;
    }

    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(props.corsAllowedOrigins().toArray(String[]::new))
                .allowedMethods("GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .exposedHeaders("X-Request-Id", "Idempotent-Replayed")
                .maxAge(3600);
    }

    /** /images/** lay tu classpath static/images (mac dinh cua Spring Boot); /uploads/** lay tu thu muc uploads. */
    @Override
    public void addResourceHandlers(org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(uploadsRoot().toUri().toString())
                .setCachePeriod(3600);
    }

    public java.nio.file.Path uploadsRoot() {
        return java.nio.file.Path.of(props.uploadsDir()).toAbsolutePath().normalize();
    }

    @Bean
    public OpenAPI openApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Highlands Sandbox API")
                        .version("v2")
                        .description("Demo Sandbox — Dữ liệu và giao dịch chỉ phục vụ MoMo Tech Contest 2026. "
                                + "Đây là bản giả lập cho MoMo Tech Contest 2026, không phải hệ thống thật của Highlands Coffee. Không xử lý tiền thật."))
                .components(new Components().addSecuritySchemes("bearerAuth",
                        new SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer"))
                        .addSecuritySchemes("adminKey",
                        new SecurityScheme().type(SecurityScheme.Type.APIKEY)
                                .in(SecurityScheme.In.HEADER)
                                .name("X-Admin-Key")));
    }
}
