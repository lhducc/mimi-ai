package com.mimi.bamboobean;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
@ConfigurationPropertiesScan
// Repository được khai báo dạng interface lồng (gom theo module) nên cần bật considerNestedRepositories.
@EnableJpaRepositories(considerNestedRepositories = true)
public class BambooBeanSandboxApplication {

    public static void main(String[] args) {
        SpringApplication.run(BambooBeanSandboxApplication.class, args);
    }
}
