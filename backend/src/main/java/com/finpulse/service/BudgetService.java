package com.finpulse.service;

import com.finpulse.dto.BudgetDtos;
import com.finpulse.entity.Budget;
import com.finpulse.entity.Notification;
import com.finpulse.entity.Transaction;
import com.finpulse.entity.User;
import com.finpulse.repository.BudgetRepository;
import com.finpulse.repository.NotificationRepository;
import com.finpulse.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class BudgetService {

    private final BudgetRepository budgetRepository;
    private final TransactionRepository transactionRepository;
    private final NotificationRepository notificationRepository;
    private final UserService userService;

    public BudgetService(
            BudgetRepository budgetRepository,
            TransactionRepository transactionRepository,
            NotificationRepository notificationRepository,
            UserService userService) {
        this.budgetRepository = budgetRepository;
        this.transactionRepository = transactionRepository;
        this.notificationRepository = notificationRepository;
        this.userService = userService;
    }

    public List<BudgetDtos.BudgetStatusDto> getBudgetsForMonth(int month, int year) {
        User user = userService.getCurrentUser();
        List<Budget> budgets = budgetRepository.findByUserIdAndMonthAndYear(user.getId(), month, year);
        LocalDate start = LocalDate.of(year, month, 1);
        LocalDate end = start.withDayOfMonth(start.lengthOfMonth());

        Map<String, BigDecimal> spentByCat = transactionRepository
                .findByUserIdAndTransactionDateBetweenOrderByTransactionDateDescIdDesc(user.getId(), start, end)
                .stream()
                .filter(t -> "EXPENSE".equalsIgnoreCase(t.getType()))
                .collect(Collectors.groupingBy(
                        Transaction::getCategory,
                        Collectors.mapping(Transaction::getAmount, Collectors.reducing(BigDecimal.ZERO, BigDecimal::add))
                ));

        return budgets.stream().map(b -> toStatusDto(b, spentByCat.getOrDefault(b.getCategory(), BigDecimal.ZERO))).toList();
    }

    public BudgetDtos.BudgetStatusDto upsertBudget(BudgetDtos.BudgetRequest req) {
        User user = userService.getCurrentUser();
        Budget budget = budgetRepository
                .findByUserIdAndCategoryAndMonthAndYear(user.getId(), req.category().trim(), req.month(), req.year())
                .orElseGet(Budget::new);

        budget.setUser(user);
        budget.setCategory(req.category().trim());
        budget.setMonthlyLimit(req.monthlyLimit());
        budget.setMonth(req.month());
        budget.setYear(req.year());
        Budget savedBudget = budgetRepository.save(budget);

        LocalDate start = LocalDate.of(req.year(), req.month(), 1);
        LocalDate end = start.withDayOfMonth(start.lengthOfMonth());
        BigDecimal spent = transactionRepository
                .findByUserIdAndTransactionDateBetweenOrderByTransactionDateDescIdDesc(user.getId(), start, end)
                .stream()
                .filter(t -> "EXPENSE".equalsIgnoreCase(t.getType()) && t.getCategory().equalsIgnoreCase(savedBudget.getCategory()))
                .map(Transaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return toStatusDto(savedBudget, spent);
    }

    public void deleteBudget(Long id) {
        User user = userService.getCurrentUser();
        Budget budget = budgetRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Budget not found"));
        budgetRepository.delete(budget);
    }

    public void checkAndNotifyBudgetThresholds(User user, String category, LocalDate date) {
        budgetRepository.findByUserIdAndCategoryAndMonthAndYear(
                user.getId(), category, date.getMonthValue(), date.getYear()
        ).ifPresent(budget -> {
            LocalDate start = date.withDayOfMonth(1);
            LocalDate end = date.withDayOfMonth(date.lengthOfMonth());
            BigDecimal spent = transactionRepository
                    .findByUserIdAndTransactionDateBetweenOrderByTransactionDateDescIdDesc(user.getId(), start, end)
                    .stream()
                    .filter(t -> "EXPENSE".equalsIgnoreCase(t.getType()) && t.getCategory().equalsIgnoreCase(category))
                    .map(Transaction::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            double pct = budget.getMonthlyLimit().compareTo(BigDecimal.ZERO) > 0
                    ? spent.divide(budget.getMonthlyLimit(), 4, RoundingMode.HALF_UP).doubleValue() * 100.0
                    : 0.0;

            if (pct >= 100.0) {
                createNotification(user, "Budget Exceeded: " + category,
                        String.format("You have spent ₹%.0f against your ₹%.0f %s budget (%.0f%%).",
                                spent, budget.getMonthlyLimit(), category, pct),
                        "BUDGET_EXCEEDED");
            } else if (pct >= 80.0) {
                createNotification(user, "Budget Warning: " + category,
                        String.format("You have reached %.0f%% of your ₹%.0f %s budget (₹%.0f spent).",
                                pct, budget.getMonthlyLimit(), category, spent),
                        "BUDGET_WARNING");
            }
        });
    }

    private void createNotification(User user, String title, String message, String type) {
        Notification n = new Notification();
        n.setUser(user);
        n.setTitle(title);
        n.setMessage(message);
        n.setType(type);
        notificationRepository.save(n);
    }

    private BudgetDtos.BudgetStatusDto toStatusDto(Budget b, BigDecimal spent) {
        BigDecimal remaining = b.getMonthlyLimit().subtract(spent);
        double pct = b.getMonthlyLimit().compareTo(BigDecimal.ZERO) > 0
                ? spent.divide(b.getMonthlyLimit(), 4, RoundingMode.HALF_UP).doubleValue() * 100.0
                : 0.0;
        String status = pct >= 100.0 ? "EXCEEDED" : (pct >= 80.0 ? "WARNING" : "SAFE");
        return new BudgetDtos.BudgetStatusDto(
                b.getId(), b.getCategory(), b.getMonthlyLimit(), spent, remaining,
                Math.round(pct * 10.0) / 10.0, status, b.getMonth(), b.getYear()
        );
    }
}
