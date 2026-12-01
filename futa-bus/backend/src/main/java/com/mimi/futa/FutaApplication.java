package com.mimi.futa;

import java.util.TimeZone;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@ConfigurationPropertiesScan
@EnableScheduling
public class FutaApplication {
  public static void main(String[] args) {
    // All timestamps are stored as UTC; the JDBC drivers use the JVM zone for TIMESTAMP columns.
    TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
    SpringApplication.run(FutaApplication.class, args);
  }
}
