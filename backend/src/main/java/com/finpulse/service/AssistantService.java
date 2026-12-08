package com.finpulse.service;

import com.finpulse.dto.AssistantDtos;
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
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AssistantService {

    private final TransactionRepository transactionRepository;
    private final BudgetService budgetService;
    private final GoalService goalService;
    private final UserService userService;

    public AssistantService(
            TransactionRepository transactionRepository,
            BudgetService budgetService,
            GoalService goalService,
            UserService userService) {
        this.transactionRepository = transactionRepository;
        this.budgetService = budgetService;
        this.goalService = goalService;
        this.userService = userService;
    }

    public AssistantDtos.AssistantResponse answer(String rawPrompt) {
        User user = userService.getCurrentUser();
        String prompt = rawPrompt == null ? "" : rawPrompt.toLowerCase().trim();
        LocalDate now = LocalDate.now();
        YearMonth currentYm = YearMonth.from(now);

        List<Transaction> all = transactionRepository.findByUserIdOrderByTransactionDateDescIdDesc(user.getId());
        List<Transaction> monthTx = all.stream()
                .filter(t -> YearMonth.from(t.getTransactionDate()).equals(currentYm))
                .toList();

        BigDecimal monthIncome = sum(monthTx, "INCOME");
        BigDecimal monthExpense = sum(monthTx, "EXPENSE");
        BigDecimal monthSavings = monthIncome.subtract(monthExpense);
        double savingsRate = monthIncome.compareTo(BigDecimal.ZERO) > 0
                ? monthSavings.divide(monthIncome, 4, RoundingMode.HALF_UP).doubleValue() * 100.0
                : 0.0;

        Map<String, BigDecimal> byCategory = monthTx.stream()
                .filter(t -> "EXPENSE".equalsIgnoreCase(t.getType()))
                .collect(Collectors.groupingBy(
                        Transaction::getCategory,
                        Collectors.mapping(Transaction::getAmount, Collectors.reducing(BigDecimal.ZERO, BigDecimal::add))
                ));

        List<Map.Entry<String, BigDecimal>> topCategories = byCategory.entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .toList();

        List<BudgetDtos.BudgetStatusDto> budgets = budgetService.getBudgetsForMonth(now.getMonthValue(), now.getYear());
        List<GoalDtos.GoalViewDto> goals = goalService.listGoals();

        List<String> defaultPrompts = List.of(
                "Generate my monthly financial summary",
                "Where am I overspending or wasting money?",
                "Suggest a realistic 50/30/20 budget for me",
                "How can I reach my savings goals faster?"
        );

        // Rule-based + real data routing
        if (prompt.contains("sip") || prompt.contains("compound") || prompt.contains("50/30/20") || prompt.contains("explain")) {
            if (prompt.contains("sip")) {
                return new AssistantDtos.AssistantResponse(
                        "A Systematic Investment Plan (SIP) lets you invest a fixed amount every month into mutual funds. "
                                + "Because of rupee-cost averaging and compounding, even ₹3,000/month at 12% annual return grows to ~₹6.97 Lakhs in 10 years. "
                                + String.format("With your current monthly surplus of ₹%.0f, you could comfortably start a ₹%.0f/month SIP.",
                                monthSavings.max(BigDecimal.ZERO),
                                monthSavings.max(BigDecimal.ZERO).multiply(new BigDecimal("0.4"))),
                        List.of("Rule-based calculation using your live monthly surplus", "Try the SIP Calculator tab to test different amounts"),
                        defaultPrompts
                );
            }
            if (prompt.contains("50/30/20") || prompt.contains("budget")) {
                BigDecimal base = monthIncome.compareTo(BigDecimal.ZERO) > 0 ? monthIncome : user.getMonthlyIncomeBaseline();
                if (base == null || base.compareTo(BigDecimal.ZERO) <= 0) base = new BigDecimal("50000");
                BigDecimal needs = base.multiply(new BigDecimal("0.50"));
                BigDecimal wants = base.multiply(new BigDecimal("0.30"));
                BigDecimal invest = base.multiply(new BigDecimal("0.20"));
                return new AssistantDtos.AssistantResponse(
                        String.format("Based on your ₹%.0f monthly income, here is a realistic 50/30/20 budget:\n"
                                + "• **Needs (50%) — ₹%.0f**: Rent, Bills, Groceries, Transportation, Education, Healthcare.\n"
                                + "• **Wants (30%) — ₹%.0f**: Dining out, Entertainment, Shopping.\n"
                                + "• **Savings & Goals (20%) — ₹%.0f**: Emergency Fund, SIPs, Savings Goals.",
                                base, needs, wants, invest),
                        List.of(
                                String.format("Your actual spending this month: ₹%.0f", monthExpense),
                                String.format("Current savings rate: %.1f%%", savingsRate)
                        ),
                        defaultPrompts
                );
            }
        }

        if (prompt.contains("overspend") || prompt.contains("cut") || prompt.contains("unnecessary") || prompt.contains("habit")) {
            List<BudgetDtos.BudgetStatusDto> risky = budgets.stream()
                    .filter(b -> !"SAFE".equals(b.status()))
                    .toList();
            StringBuilder reply = new StringBuilder();
            if (!topCategories.isEmpty()) {
                var top = topCategories.get(0);
                reply.append(String.format("Your highest spending category this month is **%s** at **₹%.0f**.", top.getKey(), top.getValue()));
                if (topCategories.size() > 1) {
                    var second = topCategories.get(1);
                    reply.append(String.format(" Followed by **%s** at **₹%.0f**.", second.getKey(), second.getValue()));
                }
            } else {
                reply.append("You haven't recorded any expenses this month yet.");
            }
            if (!risky.isEmpty()) {
                reply.append("\n\n**Budget Alerts:**\n");
                for (var b : risky) {
                    reply.append(String.format("• %s is at **%.0f%%** (₹%.0f / ₹%.0f).\n", b.category(), b.utilizationPct(), b.spent(), b.monthlyLimit()));
                }
            }
            reply.append("\n**Actionable Tip:** Trimming discretionary categories (Food delivery, Shopping, Entertainment) by 15% this month could save you roughly ₹"
                    + byCategory.entrySet().stream()
                    .filter(e -> List.of("Food", "Shopping", "Entertainment").contains(e.getKey()))
                    .map(Map.Entry::getValue)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .multiply(new BigDecimal("0.15")).setScale(0, RoundingMode.HALF_UP) + ".");

            return new AssistantDtos.AssistantResponse(
                    reply.toString(),
                    List.of(
                            String.format("%d budget(s) above 80%% threshold", risky.size()),
                            String.format("Total month expenses: ₹%.0f", monthExpense)
                    ),
                    defaultPrompts
            );
        }

        if (prompt.contains("goal") || prompt.contains("save") || prompt.contains("target")) {
            if (goals.isEmpty()) {
                return new AssistantDtos.AssistantResponse(
                        "You don't have any active savings goals yet. Start with an **Emergency Fund** equal to 3–6 months of expenses (around ₹"
                                + monthExpense.multiply(new BigDecimal("3")).setScale(0, RoundingMode.HALF_UP) + ").",
                        List.of("Create your first goal in the Savings Goals page"),
                        defaultPrompts
                );
            }
            GoalDtos.GoalViewDto nextGoal = goals.get(0);
            return new AssistantDtos.AssistantResponse(
                    String.format("You have **%d active savings goal(s)**. Your nearest target is **%s** (%.1f%% complete, ₹%.0f remaining). "
                            + "To hit it on schedule by %s, aim for **₹%.0f/month**.",
                            goals.size(), nextGoal.title(), nextGoal.progressPct(), nextGoal.remainingAmount(),
                            nextGoal.targetDate(), nextGoal.requiredMonthlyContribution()),
                    goals.stream().map(g -> String.format("%s: %.1f%% (₹%.0f / ₹%.0f)", g.title(), g.progressPct(), g.currentAmount(), g.targetAmount())).toList(),
                    defaultPrompts
            );
        }

        // Default: Monthly financial summary
        String topCatText = topCategories.isEmpty() ? "N/A"
                : topCategories.get(0).getKey() + " (₹" + topCategories.get(0).getValue().setScale(0, RoundingMode.HALF_UP) + ")";
        String summary = String.format(
                "Here is your **live financial summary for %s %d**:\n"
                        + "• **Monthly Income:** ₹%.0f\n"
                        + "• **Monthly Expenses:** ₹%.0f\n"
                        + "• **Net Savings:** ₹%.0f (**%.1f%%** savings rate)\n"
                        + "• **Top Expense Category:** %s\n\n"
                        + "%s",
                now.getMonth().name().substring(0, 1) + now.getMonth().name().substring(1).toLowerCase(),
                now.getYear(),
                monthIncome, monthExpense, monthSavings, savingsRate, topCatText,
                savingsRate >= 20
                        ? "Great job! You are exceeding the 20% savings benchmark."
                        : "Tip: Aim to push your savings rate above 20% by reviewing your top expense category."
        );

        return new AssistantDtos.AssistantResponse(
                summary,
                List.of(
                        String.format("Savings Rate: %.1f%%", savingsRate),
                        String.format("Active Budgets: %d | Active Goals: %d", budgets.size(), goals.size())
                ),
                defaultPrompts
        );
    }

    private BigDecimal sum(List<Transaction> list, String type) {
        return list.stream()
                .filter(t -> type.equalsIgnoreCase(t.getType()))
                .map(Transaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
