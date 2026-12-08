package com.finpulse.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false, unique = true, length = 160)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(nullable = false, length = 30)
    private String role = "USER";

    @Column(nullable = false, length = 10)
    private String currency = "INR";

    @Column(name = "monthly_income_baseline", precision = 14, scale = 2)
    private BigDecimal monthlyIncomeBaseline = BigDecimal.ZERO;

    @Column(name = "daily_spend_limit", precision = 14, scale = 2)
    private BigDecimal dailySpendLimit = new BigDecimal("1500.00");

    @Column(name = "onboarding_completed", nullable = false)
    private boolean onboardingCompleted = false;

    @Column(name = "reset_token", length = 120)
    private String resetToken;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }

    public BigDecimal getMonthlyIncomeBaseline() { return monthlyIncomeBaseline; }
    public void setMonthlyIncomeBaseline(BigDecimal monthlyIncomeBaseline) { this.monthlyIncomeBaseline = monthlyIncomeBaseline; }

    public BigDecimal getDailySpendLimit() { return dailySpendLimit; }
    public void setDailySpendLimit(BigDecimal dailySpendLimit) { this.dailySpendLimit = dailySpendLimit; }

    public boolean isOnboardingCompleted() { return onboardingCompleted; }
    public void setOnboardingCompleted(boolean onboardingCompleted) { this.onboardingCompleted = onboardingCompleted; }

    public String getResetToken() { return resetToken; }
    public void setResetToken(String resetToken) { this.resetToken = resetToken; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
