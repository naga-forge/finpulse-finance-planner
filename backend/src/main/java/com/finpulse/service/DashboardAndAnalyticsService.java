package com.finpulse.service;

import com.finpulse.dto.BudgetDtos;
import com.finpulse.dto.GoalDtos;
import com.finpulse.entity.Transaction;
import com.finpulse.entity.User;
import com.finpulse.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DashboardAndAnalyticsService {

    private final TransactionRepository transactionRepository;
    private final BudgetService budgetService;
    private final GoalService goalService;
    private final UserService userService;

    public DashboardAndAnalyticsService(
            TransactionRepository transactionRepository,
            BudgetService budgetService,
            GoalService goalService,
            UserService userService) {
        this.transactionRepository = transactionRepository;
        this.budgetService = budgetService;
        this.goalService = goalService;
        this.userService = userService;
    }

    public Map<String, Object> getDashboardSummary() {
        User user = userService.getCurrentUser();
        List<Transaction> all = transactionRepository.findByUserIdOrderByTransactionDateDescIdDesc(user.getId());
        LocalDate now = LocalDate.now();
        YearMonth currentYm = YearMonth.from(now);

        BigDecimal totalIncome = sumByType(all, "INCOME");
        BigDecimal totalExpenses = sumByType(all, "EXPENSE");
        BigDecimal totalBalance = totalIncome.subtract(totalExpenses);

        List<Transaction> thisMonthTx = all.stream()
                .filter(t -> YearMonth.from(t.getTransactionDate()).equals(currentYm))
                .toList();

        BigDecimal monthlyIncome = sumByType(thisMonthTx, "INCOME");
        BigDecimal monthlyExpenses = sumByType(thisMonthTx, "EXPENSE");
        BigDecimal monthlySavings = monthlyIncome.subtract(monthlyExpenses);
        double savingsPct = monthlyIncome.compareTo(BigDecimal.ZERO) > 0
                ? monthlySavings.divide(monthlyIncome, 4, RoundingMode.HALF_UP).doubleValue() * 100.0
                : 0.0;

        List<BudgetDtos.BudgetStatusDto> budgets = budgetService.getBudgetsForMonth(now.getMonthValue(), now.getYear());
        BigDecimal budgetTotal = budgets.stream().map(BudgetDtos.BudgetStatusDto::monthlyLimit).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal budgetUsed = budgets.stream().map(BudgetDtos.BudgetStatusDto::spent).reduce(BigDecimal.ZERO, BigDecimal::add);
        double budgetUtilPct = budgetTotal.compareTo(BigDecimal.ZERO) > 0
                ? budgetUsed.divide(budgetTotal, 4, RoundingMode.HALF_UP).doubleValue() * 100.0
                : 0.0;

        List<GoalDtos.GoalViewDto> goals = goalService.listGoals();

        // Expense breakdown for current month
        List<Map<String, Object>> expenseBreakdown = thisMonthTx.stream()
                .filter(t -> "EXPENSE".equalsIgnoreCase(t.getType()))
                .collect(Collectors.groupingBy(
                        Transaction::getCategory,
                        Collectors.mapping(Transaction::getAmount, Collectors.reducing(BigDecimal.ZERO, BigDecimal::add))
                ))
                .entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .map(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("category", e.getKey());
                    m.put("amount", e.getValue());
                    return m;
                }).toList();

        // Monthly trends (last 6 months)
        List<Map<String, Object>> monthlyTrends = buildMonthlyTrends(all, 6);

        // Upcoming bills (recurring expenses)
        List<Transaction> upcomingBills = all.stream()
                .filter(t -> t.isRecurring() && "EXPENSE".equalsIgnoreCase(t.getType()))
                .limit(5)
                .toList();

        // Today's spending & No-spend streak
        BigDecimal todaySpent = all.stream()
                .filter(t -> "EXPENSE".equalsIgnoreCase(t.getType()) && t.getTransactionDate().equals(now))
                .map(Transaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        int noSpendStreak = computeNoSpendStreak(all, now);
        int healthScore = computeHealthScore(savingsPct, budgetUtilPct, budgets, goals, totalBalance);

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalBalance", totalBalance);
        summary.put("totalIncome", totalIncome);
        summary.put("totalExpenses", totalExpenses);
        summary.put("monthlyIncome", monthlyIncome);
        summary.put("monthlyExpenses", monthlyExpenses);
        summary.put("monthlySavings", monthlySavings);
        summary.put("savingsPercentage", Math.round(savingsPct * 10.0) / 10.0);
        summary.put("monthlyBudgetTotal", budgetTotal);
        summary.put("monthlyBudgetUsed", budgetUsed);
        summary.put("budgetUtilizationPct", Math.round(budgetUtilPct * 10.0) / 10.0);
        summary.put("financialHealthScore", healthScore);
        summary.put("todaySpent", todaySpent);
        summary.put("dailySpendLimit", user.getDailySpendLimit());
        summary.put("noSpendStreakDays", noSpendStreak);
        summary.put("recentTransactions", all.stream().limit(6).toList());
        summary.put("expenseBreakdown", expenseBreakdown);
        summary.put("monthlyTrends", monthlyTrends);
        summary.put("upcomingBills", upcomingBills);
        summary.put("goalsProgress", goals);
        summary.put("budgets", budgets);
        return summary;
    }

    public Map<String, Object> getAnalyticsReport() {
        User user = userService.getCurrentUser();
        List<Transaction> all = transactionRepository.findByUserIdOrderByTransactionDateDescIdDesc(user.getId());
        LocalDate now = LocalDate.now();
        YearMonth currentYm = YearMonth.from(now);
        YearMonth prevYm = currentYm.minusMonths(1);

        // Weekly spending (last 7 days)
        List<Map<String, Object>> weeklySpending = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate d = now.minusDays(i);
            BigDecimal dayExp = all.stream()
                    .filter(t -> "EXPENSE".equalsIgnoreCase(t.getType()) && t.getTransactionDate().equals(d))
                    .map(Transaction::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("day", d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH));
            item.put("date", d.toString());
            item.put("expense", dayExp);
            weeklySpending.add(item);
        }

        // Monthly & savings growth (last 6 months)
        List<Map<String, Object>> monthlyTrends = buildMonthlyTrends(all, 6);
        BigDecimal cumulativeSavings = BigDecimal.ZERO;
        List<Map<String, Object>> savingsGrowth = new ArrayList<>();
        for (Map<String, Object> m : monthlyTrends) {
            BigDecimal sav = (BigDecimal) m.get("savings");
            cumulativeSavings = cumulativeSavings.add(sav);
            Map<String, Object> sg = new LinkedHashMap<>();
            sg.put("month", m.get("month"));
            sg.put("monthlySavings", sav);
            sg.put("cumulativeSavings", cumulativeSavings);
            savingsGrowth.add(sg);
        }

        // Category distribution (all-time or current year)
        int currentYear = now.getYear();
        List<Transaction> annualTx = all.stream()
                .filter(t -> t.getTransactionDate().getYear() == currentYear)
                .toList();

        List<Map<String, Object>> categoryDistribution = annualTx.stream()
                .filter(t -> "EXPENSE".equalsIgnoreCase(t.getType()))
                .collect(Collectors.groupingBy(
                        Transaction::getCategory,
                        Collectors.mapping(Transaction::getAmount, Collectors.reducing(BigDecimal.ZERO, BigDecimal::add))
                ))
                .entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .map(e -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("category", e.getKey());
                    row.put("amount", e.getValue());
                    return row;
                }).toList();

        // Month-over-Month comparison
        BigDecimal currMonthExp = sumByType(all.stream().filter(t -> YearMonth.from(t.getTransactionDate()).equals(currentYm)).toList(), "EXPENSE");
        BigDecimal prevMonthExp = sumByType(all.stream().filter(t -> YearMonth.from(t.getTransactionDate()).equals(prevYm)).toList(), "EXPENSE");
        BigDecimal currMonthInc = sumByType(all.stream().filter(t -> YearMonth.from(t.getTransactionDate()).equals(currentYm)).toList(), "INCOME");
        BigDecimal prevMonthInc = sumByType(all.stream().filter(t -> YearMonth.from(t.getTransactionDate()).equals(prevYm)).toList(), "INCOME");

        double expChangePct = prevMonthExp.compareTo(BigDecimal.ZERO) > 0
                ? currMonthExp.subtract(prevMonthExp).divide(prevMonthExp, 4, RoundingMode.HALF_UP).doubleValue() * 100.0
                : 0.0;
        double incChangePct = prevMonthInc.compareTo(BigDecimal.ZERO) > 0
                ? currMonthInc.subtract(prevMonthInc).divide(prevMonthInc, 4, RoundingMode.HALF_UP).doubleValue() * 100.0
                : 0.0;

        Map<String, Object> mom = new LinkedHashMap<>();
        mom.put("currentMonthExpense", currMonthExp);
        mom.put("previousMonthExpense", prevMonthExp);
        mom.put("expenseChangePct", Math.round(expChangePct * 10.0) / 10.0);
        mom.put("currentMonthIncome", currMonthInc);
        mom.put("previousMonthIncome", prevMonthInc);
        mom.put("incomeChangePct", Math.round(incChangePct * 10.0) / 10.0);

        Map<String, Object> annualSummary = new LinkedHashMap<>();
        BigDecimal annInc = sumByType(annualTx, "INCOME");
        BigDecimal annExp = sumByType(annualTx, "EXPENSE");
        annualSummary.put("year", currentYear);
        annualSummary.put("totalIncome", annInc);
        annualSummary.put("totalExpenses", annExp);
        annualSummary.put("netSavings", annInc.subtract(annExp));
        annualSummary.put("transactionCount", annualTx.size());

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("weeklySpending", weeklySpending);
        report.put("monthlyTrends", monthlyTrends);
        report.put("savingsGrowth", savingsGrowth);
        report.put("categoryDistribution", categoryDistribution);
        report.put("highestSpendingCategories", categoryDistribution.stream().limit(5).toList());
        report.put("monthOverMonth", mom);
        report.put("annualSummary", annualSummary);
        return report;
    }

    private List<Map<String, Object>> buildMonthlyTrends(List<Transaction> all, int monthsBack) {
        YearMonth nowYm = YearMonth.now();
        List<Map<String, Object>> list = new ArrayList<>();
        for (int i = monthsBack - 1; i >= 0; i--) {
            YearMonth ym = nowYm.minusMonths(i);
            List<Transaction> txInMonth = all.stream()
                    .filter(t -> YearMonth.from(t.getTransactionDate()).equals(ym))
                    .toList();
            BigDecimal inc = sumByType(txInMonth, "INCOME");
            BigDecimal exp = sumByType(txInMonth, "EXPENSE");
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("month", ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + String.valueOf(ym.getYear()).substring(2));
            row.put("income", inc);
            row.put("expense", exp);
            row.put("savings", inc.subtract(exp));
            list.add(row);
        }
        return list;
    }

    private int computeNoSpendStreak(List<Transaction> all, LocalDate today) {
        Set<LocalDate> spendDates = all.stream()
                .filter(t -> "EXPENSE".equalsIgnoreCase(t.getType()))
                .map(Transaction::getTransactionDate)
                .collect(Collectors.toSet());
        int streak = 0;
        LocalDate cursor = today;
        for (int i = 0; i < 60; i++) {
            if (!spendDates.contains(cursor)) {
                streak++;
                cursor = cursor.minusDays(1);
            } else {
                break;
            }
        }
        return streak;
    }

    private int computeHealthScore(
            double savingsPct,
            double budgetUtilPct,
            List<BudgetDtos.BudgetStatusDto> budgets,
            List<GoalDtos.GoalViewDto> goals,
            BigDecimal totalBalance) {
        int score = 0;
        // 1. Savings rate (max 40 pts)
        if (savingsPct >= 30) score += 40;
        else if (savingsPct >= 20) score += 32;
        else if (savingsPct >= 10) score += 22;
        else if (savingsPct > 0) score += 12;

        // 2. Budget discipline (max 30 pts)
        if (budgets.isEmpty()) {
            score += 15;
        } else {
            long exceeded = budgets.stream().filter(b -> "EXCEEDED".equals(b.status())).count();
            if (exceeded == 0 && budgetUtilPct <= 85) score += 30;
            else if (exceeded == 0) score += 24;
            else if (exceeded == 1) score += 16;
            else score += 8;
        }

        // 3. Goals & Positive Balance (max 30 pts)
        if (totalBalance.compareTo(BigDecimal.ZERO) > 0) score += 15;
        if (!goals.isEmpty()) {
            double avgGoalPct = goals.stream().mapToDouble(GoalDtos.GoalViewDto::progressPct).average().orElse(0);
            score += (int) Math.min(15, Math.round(avgGoalPct * 0.15));
        } else {
            score += 5;
        }
        return Math.max(10, Math.min(100, score));
    }

    private BigDecimal sumByType(List<Transaction> list, String type) {
        return list.stream()
                .filter(t -> type.equalsIgnoreCase(t.getType()))
                .map(Transaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
