package com.finpulse.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;

public class GoalDtos {
    public record GoalRequest(
            @NotBlank(message = "Title is required") String title,
            @NotBlank(message = "Category is required") String category,
            @NotNull @DecimalMin("1.00") BigDecimal targetAmount,
            BigDecimal currentAmount,
            @NotNull LocalDate targetDate,
            BigDecimal monthlyContribution
    ) {}

    public record GoalContributeRequest(
            @NotNull @DecimalMin("1.00") BigDecimal amount
    ) {}

    public record GoalViewDto(
            Long id,
            String title,
            String category,
            BigDecimal targetAmount,
            BigDecimal currentAmount,
            BigDecimal remainingAmount,
            double progressPct,
            LocalDate targetDate,
            BigDecimal monthlyContribution,
            BigDecimal requiredMonthlyContribution,
            LocalDate estimatedCompletionDate
    ) {}
}
