package com.finpulse.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public class BudgetDtos {
    public record BudgetRequest(
            @NotBlank(message = "Category is required") String category,
            @NotNull(message = "Monthly limit is required") @DecimalMin("1.00") BigDecimal monthlyLimit,
            @Min(1) @Max(12) int month,
            @Min(2000) @Max(2100) int year
    ) {}

    public record BudgetStatusDto(
            Long id,
            String category,
            BigDecimal monthlyLimit,
            BigDecimal spent,
            BigDecimal remaining,
            double utilizationPct,
            String status, // SAFE, WARNING, EXCEEDED
            int month,
            int year
    ) {}
}
