package com.finpulse.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;

public class TransactionDtos {
    public record TransactionRequest(
            @NotBlank(message = "Type is required") String type,
            @NotNull(message = "Amount is required") @DecimalMin(value = "0.01", message = "Amount must be positive") BigDecimal amount,
            @NotBlank(message = "Category is required") String category,
            String source,
            String paymentMethod,
            @NotNull(message = "Date is required") LocalDate transactionDate,
            String notes,
            boolean recurring,
            String recurringFrequency,
            LocalDate nextDueDate
    ) {}
}
