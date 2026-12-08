package com.finpulse.service;

import com.finpulse.dto.GoalDtos;
import com.finpulse.entity.Notification;
import com.finpulse.entity.SavingsGoal;
import com.finpulse.entity.User;
import com.finpulse.repository.NotificationRepository;
import com.finpulse.repository.SavingsGoalRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class GoalService {

    private final SavingsGoalRepository goalRepository;
    private final NotificationRepository notificationRepository;
    private final UserService userService;

    public GoalService(
            SavingsGoalRepository goalRepository,
            NotificationRepository notificationRepository,
            UserService userService) {
        this.goalRepository = goalRepository;
        this.notificationRepository = notificationRepository;
        this.userService = userService;
    }

    public List<GoalDtos.GoalViewDto> listGoals() {
        User user = userService.getCurrentUser();
        return goalRepository.findByUserIdOrderByTargetDateAsc(user.getId())
                .stream()
                .map(this::toViewDto)
                .toList();
    }

    public GoalDtos.GoalViewDto createGoal(GoalDtos.GoalRequest req) {
        User user = userService.getCurrentUser();
        SavingsGoal goal = new SavingsGoal();
        goal.setUser(user);
        applyRequest(goal, req);
        return toViewDto(goalRepository.save(goal));
    }

    public GoalDtos.GoalViewDto updateGoal(Long id, GoalDtos.GoalRequest req) {
        User user = userService.getCurrentUser();
        SavingsGoal goal = goalRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Savings goal not found"));
        applyRequest(goal, req);
        return toViewDto(goalRepository.save(goal));
    }

    public GoalDtos.GoalViewDto contribute(Long id, BigDecimal amount) {
        User user = userService.getCurrentUser();
        SavingsGoal goal = goalRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Savings goal not found"));
        goal.setCurrentAmount(goal.getCurrentAmount().add(amount));
        goal = goalRepository.save(goal);

        if (goal.getCurrentAmount().compareTo(goal.getTargetAmount()) >= 0) {
            Notification n = new Notification();
            n.setUser(user);
            n.setTitle("Goal Achieved: " + goal.getTitle());
            n.setMessage(String.format("Congratulations! You reached your ₹%.0f goal for %s.",
                    goal.getTargetAmount(), goal.getTitle()));
            n.setType("GOAL_MILESTONE");
            notificationRepository.save(n);
        }
        return toViewDto(goal);
    }

    public void deleteGoal(Long id) {
        User user = userService.getCurrentUser();
        SavingsGoal goal = goalRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Savings goal not found"));
        goalRepository.delete(goal);
    }

    private void applyRequest(SavingsGoal goal, GoalDtos.GoalRequest req) {
        goal.setTitle(req.title().trim());
        goal.setCategory(req.category().trim());
        goal.setTargetAmount(req.targetAmount());
        goal.setCurrentAmount(req.currentAmount() != null ? req.currentAmount() : BigDecimal.ZERO);
        goal.setTargetDate(req.targetDate());
        goal.setMonthlyContribution(req.monthlyContribution() != null ? req.monthlyContribution() : BigDecimal.ZERO);
    }

    public GoalDtos.GoalViewDto toViewDto(SavingsGoal g) {
        BigDecimal remaining = g.getTargetAmount().subtract(g.getCurrentAmount()).max(BigDecimal.ZERO);
        double pct = g.getTargetAmount().compareTo(BigDecimal.ZERO) > 0
                ? Math.min(100.0, g.getCurrentAmount().divide(g.getTargetAmount(), 4, RoundingMode.HALF_UP).doubleValue() * 100.0)
                : 0.0;

        long monthsLeft = Math.max(1, ChronoUnit.MONTHS.between(LocalDate.now(), g.getTargetDate()));
        BigDecimal requiredMonthly = remaining.divide(BigDecimal.valueOf(monthsLeft), 2, RoundingMode.CEILING);

        LocalDate estimatedCompletion = g.getTargetDate();
        if (remaining.compareTo(BigDecimal.ZERO) == 0) {
            estimatedCompletion = LocalDate.now();
        } else if (g.getMonthlyContribution() != null && g.getMonthlyContribution().compareTo(BigDecimal.ZERO) > 0) {
            long estMonths = remaining.divide(g.getMonthlyContribution(), 0, RoundingMode.CEILING).longValue();
            estimatedCompletion = LocalDate.now().plusMonths(estMonths);
        }

        return new GoalDtos.GoalViewDto(
                g.getId(),
                g.getTitle(),
                g.getCategory(),
                g.getTargetAmount(),
                g.getCurrentAmount(),
                remaining,
                Math.round(pct * 10.0) / 10.0,
                g.getTargetDate(),
                g.getMonthlyContribution(),
                requiredMonthly,
                estimatedCompletion
        );
    }
}
