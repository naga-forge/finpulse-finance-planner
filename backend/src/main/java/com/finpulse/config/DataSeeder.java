package com.finpulse.config;

import com.finpulse.entity.User;
import com.finpulse.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.email:admin@finpulse.local}")
    private String adminEmail;

    @Value("${app.admin.password:ChangeMe@123}")
    private String adminPassword;

    @Value("${app.admin.name:FinPulse Admin}")
    private String adminName;

    public DataSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        String normalizedEmail = adminEmail.trim().toLowerCase();
        if (userRepository.existsByEmail(normalizedEmail)) {
            return;
        }

        User admin = new User();
        admin.setFullName(adminName);
        admin.setEmail(normalizedEmail);
        admin.setPasswordHash(passwordEncoder.encode(adminPassword));
        admin.setRole("ADMIN");
        admin.setCurrency("INR");
        admin.setMonthlyIncomeBaseline(BigDecimal.ZERO);
        admin.setDailySpendLimit(new BigDecimal("2000.00"));
        admin.setOnboardingCompleted(true);
        userRepository.save(admin);
    }
}
