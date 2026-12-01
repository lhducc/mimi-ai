package com.sandbox.lotte;

import com.sandbox.lotte.config.SqlDumpAutoImporter;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class LotteApplication {
    public static void main(String[] args) {
        SpringApplication app = new SpringApplication(LotteApplication.class);
        app.addListeners(new SqlDumpAutoImporter("lotte.sql"));
        app.run(args);
    }
}
