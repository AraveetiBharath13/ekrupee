package com.eleaid;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class EleAidApplication {
    public static void main(String[] args) {
        SpringApplication.run(EleAidApplication.class, args);
    }
}
