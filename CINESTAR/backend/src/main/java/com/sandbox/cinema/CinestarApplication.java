package com.sandbox.cinema;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class CinestarApplication {
    public static void main(String[] args) {
        SpringApplication.run(CinestarApplication.class, args);
    }
}
