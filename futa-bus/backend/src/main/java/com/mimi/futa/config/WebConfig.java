package com.mimi.futa.config;

import jakarta.servlet.MultipartConfigElement;
import java.nio.file.Path;
import org.springframework.boot.web.servlet.MultipartConfigFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.util.unit.DataSize;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** CORS for the web app, and /uploads/** from the uploads directory. /images/** comes from static/. */
@Configuration
public class WebConfig implements WebMvcConfigurer {
  private final SandboxProps props;

  public WebConfig(SandboxProps props) {
    this.props = props;
  }

  /** Raises the 1 MB servlet default so admin image uploads up to 5 MB reach the controller, which enforces the limit. */
  @Bean
  public MultipartConfigElement multipartConfigElement() {
    MultipartConfigFactory f = new MultipartConfigFactory();
    f.setMaxFileSize(DataSize.ofMegabytes(6));
    f.setMaxRequestSize(DataSize.ofMegabytes(7));
    return f.createMultipartConfig();
  }

  @Override
  public void addCorsMappings(CorsRegistry registry) {
    registry.addMapping("/**")
        .allowedOrigins(props.corsOrigins().split(","))
        .allowedMethods("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS")
        .allowedHeaders("*");
  }

  @Override
  public void addResourceHandlers(ResourceHandlerRegistry registry) {
    String dir = Path.of(props.uploadsDir()).toAbsolutePath().toUri().toString();
    registry.addResourceHandler("/uploads/**").addResourceLocations(dir.endsWith("/") ? dir : dir + "/");
  }
}
