package com.sandbox.cinema;

import com.sandbox.cinema.config.SqlDumpAutoImporter;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class CinestarApplication {
    public static void main(String[] args) {
        SpringApplication app = new SpringApplication(CinestarApplication.class);
        app.addListeners(new SqlDumpAutoImporter("cinestar_cinema.sql"));
        app.run(args);
    }
}
