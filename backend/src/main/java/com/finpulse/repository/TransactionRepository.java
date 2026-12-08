package com.finpulse.repository;

import com.finpulse.entity.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    List<Transaction> findByUserIdOrderByTransactionDateDescIdDesc(Long userId);
    List<Transaction> findByUserIdAndTypeOrderByTransactionDateDescIdDesc(Long userId, String type);
    List<Transaction> findByUserIdAndTransactionDateBetweenOrderByTransactionDateDescIdDesc(
            Long userId, LocalDate startDate, LocalDate endDate);
    List<Transaction> findByUserIdAndRecurringTrueOrderByNextDueDateAsc(Long userId);
    Optional<Transaction> findByIdAndUserId(Long id, Long userId);
}
