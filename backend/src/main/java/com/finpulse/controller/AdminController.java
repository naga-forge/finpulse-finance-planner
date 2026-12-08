package com.finpulse.controller;

import com.finpulse.entity.Notification;
import com.finpulse.entity.Transaction;
import com.finpulse.entity.User;
import com.finpulse.repository.*;
import com.finpulse.service.UserService;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.lang.management.ManagementFactory;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final BudgetRepository budgetRepository;
    private final SavingsGoalRepository goalRepository;
    private final NotificationRepository notificationRepository;
    private final UserService userService;

    public AdminController(
            UserRepository userRepository,
            TransactionRepository transactionRepository,
            BudgetRepository budgetRepository,
            SavingsGoalRepository goalRepository,
            NotificationRepository notificationRepository,
            UserService userService) {
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
        this.goalRepository = goalRepository;
        this.notificationRepository = notificationRepository;
        this.userService = userService;
    }

    @GetMapping("/overview")
    public ResponseEntity<Map<String, Object>> overview() {
        long totalUsers = userRepository.count();
        long totalTransactions = transactionRepository.count();
        long totalBudgets = budgetRepository.count();
        long totalGoals = goalRepository.count();

        BigDecimal totalVolume = transactionRepository.findAll().stream()
                .map(t -> t.getAmount() != null ? t.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Runtime rt = Runtime.getRuntime();
        long usedMemMb = (rt.totalMemory() - rt.freeMemory()) / (1024 * 1024);
        long maxMemMb = rt.maxMemory() / (1024 * 1024);
        long uptimeSeconds = ManagementFactory.getRuntimeMXBean().getUptime() / 1000;

        Map<String, Object> systemHealth = new LinkedHashMap<>();
        systemHealth.put("javaVersion", System.getProperty("java.version"));
        systemHealth.put("osName", System.getProperty("os.name"));
        systemHealth.put("processors", rt.availableProcessors());
        systemHealth.put("usedMemoryMb", usedMemMb);
        systemHealth.put("maxMemoryMb", maxMemMb);
        systemHealth.put("uptimeSeconds", uptimeSeconds);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalUsers", totalUsers);
        result.put("totalTransactions", totalTransactions);
        result.put("totalBudgets", totalBudgets);
        result.put("totalGoals", totalGoals);
        result.put("totalVolume", totalVolume);
        result.put("systemHealth", systemHealth);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/users")
    public ResponseEntity<List<Map<String, Object>>> listUsers() {
        List<Map<String, Object>> users = userRepository.findAll().stream()
                .map(u -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", u.getId());
                    m.put("fullName", u.getFullName());
                    m.put("email", u.getEmail());
                    m.put("role", u.getRole());
                    m.put("currency", u.getCurrency());
                    m.put("onboardingCompleted", u.isOnboardingCompleted());
                    m.put("createdAt", u.getCreatedAt());
                    return m;
                })
                .toList();
        return ResponseEntity.ok(users);
    }

    @GetMapping("/audit")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> recentAudit() {
        List<Transaction> latest = transactionRepository
                .findAll(PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "id")))
                .getContent();

        List<Map<String, Object>> rows = latest.stream().map(t -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", t.getId());
            m.put("userEmail", t.getUser() != null ? t.getUser().getEmail() : "unknown");
            m.put("type", t.getType());
            m.put("category", t.getCategory());
            m.put("amount", t.getAmount());
            m.put("paymentMethod", t.getPaymentMethod());
            m.put("transactionDate", t.getTransactionDate());
            return m;
        }).toList();
        return ResponseEntity.ok(rows);
    }

    @PostMapping("/broadcast")
    public ResponseEntity<Map<String, Object>> broadcast(@RequestBody Map<String, String> body) {
        String title = body.getOrDefault("title", "").trim();
        String message = body.getOrDefault("message", "").trim();
        if (title.isEmpty() || message.isEmpty()) {
            throw new IllegalArgumentException("Title and message are required");
        }
        List<User> allUsers = userRepository.findAll();
        List<Notification> notifications = allUsers.stream().map(u -> {
            Notification n = new Notification();
            n.setUser(u);
            n.setTitle(title);
            n.setMessage(message);
            n.setType("STREAK");
            return n;
        }).toList();
        notificationRepository.saveAll(notifications);
        return ResponseEntity.ok(Map.of(
                "sentTo", allUsers.size(),
                "message", "Broadcast delivered to " + allUsers.size() + " user(s)."
        ));
    }

    @PatchMapping("/users/{id}/role")
    public ResponseEntity<Map<String, Object>> updateRole(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        User current = userService.getCurrentUser();
        if (current.getId().equals(id)) {
            throw new IllegalArgumentException("You cannot change your own admin role");
        }
        String newRole = body.getOrDefault("role", "USER").trim().toUpperCase();
        if (!newRole.equals("USER") && !newRole.equals("ADMIN")) {
            throw new IllegalArgumentException("Role must be USER or ADMIN");
        }
        User target = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        target.setRole(newRole);
        userRepository.save(target);
        return ResponseEntity.ok(Map.of("message", "Role updated to " + newRole, "role", newRole));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<Map<String, String>> deleteUser(@PathVariable Long id) {
        User current = userService.getCurrentUser();
        if (current.getId().equals(id)) {
            throw new IllegalArgumentException("You cannot delete your own admin account");
        }
        User target = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        userRepository.delete(target);
        return ResponseEntity.ok(Map.of("message", "User deleted"));
    }
}
