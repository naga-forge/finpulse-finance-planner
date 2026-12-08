package com.finpulse.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public class UserDtos {
    public record UserProfileDto(
            Long id,
            String fullName,
            String email,
            String role,
            String currency,
            BigDecimal monthlyIncomeBaseline,
            BigDecimal dailySpendLimit,
            boolean onboardingCompleted
    ) {}

    public record UpdateProfileRequest(
            @NotBlank String fullName,
            String currency,
            BigDecimal monthlyIncomeBaseline,
            BigDecimal dailySpendLimit,
            Boolean onboardingCompleted
    ) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 6) String newPassword
    ) {}
}
