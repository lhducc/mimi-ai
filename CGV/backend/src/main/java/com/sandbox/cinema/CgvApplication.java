package com.sandbox.cinema;

import com.sandbox.cinema.config.SqlDumpAutoImporter;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class CgvApplication {
    public static void main(String[] args) {
        SpringApplication app = new SpringApplication(CgvApplication.class);
        app.addListeners(new SqlDumpAutoImporter("cgv_lumio.sql"));
        app.run(args);
    }
}
