package com.finpulse.service;

import com.finpulse.dto.TransactionDtos;
import com.finpulse.entity.Notification;
import com.finpulse.entity.Transaction;
import com.finpulse.entity.User;
import com.finpulse.repository.NotificationRepository;
import com.finpulse.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final NotificationRepository notificationRepository;
    private final BudgetService budgetService;
    private final UserService userService;

    public TransactionService(
            TransactionRepository transactionRepository,
            NotificationRepository notificationRepository,
            BudgetService budgetService,
            UserService userService) {
        this.transactionRepository = transactionRepository;
        this.notificationRepository = notificationRepository;
        this.budgetService = budgetService;
        this.userService = userService;
    }

    public List<Transaction> listTransactions(
            String type, String category, String search,
            LocalDate startDate, LocalDate endDate, Integer month, Integer year) {
        User user = userService.getCurrentUser();
        List<Transaction> all = transactionRepository.findByUserIdOrderByTransactionDateDescIdDesc(user.getId());

        return all.stream()
                .filter(t -> type == null || type.isBlank() || t.getType().equalsIgnoreCase(type))
                .filter(t -> category == null || category.isBlank() || "ALL".equalsIgnoreCase(category) || t.getCategory().equalsIgnoreCase(category))
                .filter(t -> startDate == null || !t.getTransactionDate().isBefore(startDate))
                .filter(t -> endDate == null || !t.getTransactionDate().isAfter(endDate))
                .filter(t -> month == null || t.getTransactionDate().getMonthValue() == month)
                .filter(t -> year == null || t.getTransactionDate().getYear() == year)
                .filter(t -> {
                    if (search == null || search.isBlank()) return true;
                    String q = search.toLowerCase();
                    return t.getCategory().toLowerCase().contains(q)
                            || (t.getNotes() != null && t.getNotes().toLowerCase().contains(q))
                            || (t.getSource() != null && t.getSource().toLowerCase().contains(q))
                            || t.getPaymentMethod().toLowerCase().contains(q);
                })
                .toList();
    }

    public List<Transaction> listRecurring() {
        User user = userService.getCurrentUser();
        return transactionRepository.findByUserIdAndRecurringTrueOrderByNextDueDateAsc(user.getId());
    }

    public Transaction create(TransactionDtos.TransactionRequest req) {
        User user = userService.getCurrentUser();
        Transaction tx = new Transaction();
        tx.setUser(user);
        applyRequest(tx, req);
        tx = transactionRepository.save(tx);

        if ("EXPENSE".equalsIgnoreCase(tx.getType())) {
            budgetService.checkAndNotifyBudgetThresholds(user, tx.getCategory(), tx.getTransactionDate());
            checkDailyLimit(user, tx.getTransactionDate());
        }
        return tx;
    }

    public Transaction update(Long id, TransactionDtos.TransactionRequest req) {
        User user = userService.getCurrentUser();
        Transaction tx = transactionRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Transaction not found"));
        applyRequest(tx, req);
        tx = transactionRepository.save(tx);

        if ("EXPENSE".equalsIgnoreCase(tx.getType())) {
            budgetService.checkAndNotifyBudgetThresholds(user, tx.getCategory(), tx.getTransactionDate());
        }
        return tx;
    }

    public void delete(Long id) {
        User user = userService.getCurrentUser();
        Transaction tx = transactionRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Transaction not found"));
        transactionRepository.delete(tx);
    }

    public String exportCsv() {
        User user = userService.getCurrentUser();
        List<Transaction> list = transactionRepository.findByUserIdOrderByTransactionDateDescIdDesc(user.getId());
        StringBuilder sb = new StringBuilder();
        sb.append("Date,Type,Category,Amount,PaymentMethod,Source,Recurring,Notes\n");
        for (Transaction t : list) {
            sb.append(t.getTransactionDate()).append(',')
              .append(t.getType()).append(',')
              .append(escapeCsv(t.getCategory())).append(',')
              .append(t.getAmount()).append(',')
              .append(escapeCsv(t.getPaymentMethod())).append(',')
              .append(escapeCsv(t.getSource())).append(',')
              .append(t.isRecurring()).append(',')
              .append(escapeCsv(t.getNotes())).append('\n');
        }
        return sb.toString();
    }

    public int importCsv(InputStream inputStream) {
        User user = userService.getCurrentUser();
        List<Transaction> imported = new ArrayList<>();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(inputStream, StandardCharsets.UTF_8))) {
            String line;
            boolean first = true;
            while ((line = reader.readLine()) != null) {
                if (line.isBlank()) continue;
                if (first && line.toLowerCase().contains("amount")) {
                    first = false;
                    continue;
                }
                first = false;
                String[] cols = line.split(",", -1);
                if (cols.length < 4) continue;
                Transaction tx = new Transaction();
                tx.setUser(user);
                tx.setTransactionDate(LocalDate.parse(cols[0].trim()));
                tx.setType(cols[1].trim().toUpperCase());
                tx.setCategory(cols[2].trim());
                tx.setAmount(new BigDecimal(cols[3].trim()));
                tx.setPaymentMethod(cols.length > 4 && !cols[4].isBlank() ? cols[4].trim() : "UPI");
                tx.setSource(cols.length > 5 ? cols[5].trim() : null);
                tx.setNotes(cols.length > 7 ? cols[7].trim() : (cols.length > 6 ? cols[6].trim() : ""));
                imported.add(tx);
            }
        } catch (Exception e) {
            throw new IllegalArgumentException("Failed to parse CSV: " + e.getMessage());
        }
        transactionRepository.saveAll(imported);
        return imported.size();
    }

    private void applyRequest(Transaction tx, TransactionDtos.TransactionRequest req) {
        String normalizedType = req.type().trim().toUpperCase();
        if (!normalizedType.equals("INCOME") && !normalizedType.equals("EXPENSE")) {
            throw new IllegalArgumentException("Transaction type must be INCOME or EXPENSE");
        }
        tx.setType(normalizedType);
        tx.setAmount(req.amount());
        tx.setCategory(req.category().trim());
        tx.setSource(req.source() != null ? req.source().trim() : null);
        tx.setPaymentMethod(req.paymentMethod() != null && !req.paymentMethod().isBlank()
                ? req.paymentMethod().trim().toUpperCase() : "UPI");
        tx.setTransactionDate(req.transactionDate());
        tx.setNotes(req.notes() != null ? req.notes().trim() : "");
        tx.setRecurring(req.recurring());
        tx.setRecurringFrequency(req.recurring() && req.recurringFrequency() != null
                ? req.recurringFrequency().trim().toUpperCase() : "NONE");
        tx.setNextDueDate(req.recurring() ? (req.nextDueDate() != null ? req.nextDueDate() : req.transactionDate().plusMonths(1)) : null);
    }

    private void checkDailyLimit(User user, LocalDate date) {
        if (!date.equals(LocalDate.now()) || user.getDailySpendLimit() == null) return;
        BigDecimal todaySpent = transactionRepository
                .findByUserIdAndTransactionDateBetweenOrderByTransactionDateDescIdDesc(user.getId(), date, date)
                .stream()
                .filter(t -> "EXPENSE".equalsIgnoreCase(t.getType()))
                .map(Transaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (todaySpent.compareTo(user.getDailySpendLimit()) > 0) {
            Notification n = new Notification();
            n.setUser(user);
            n.setTitle("Daily Spending Limit Exceeded");
            n.setMessage(String.format("Today's spending (₹%.0f) has crossed your daily limit of ₹%.0f.",
                    todaySpent, user.getDailySpendLimit()));
            n.setType("BUDGET_WARNING");
            notificationRepository.save(n);
        }
    }

    private String escapeCsv(String val) {
        if (val == null) return "";
        String escaped = val.replace("\"", "\"\"");
        return escaped.contains(",") || escaped.contains("\"") ? "\"" + escaped + "\"" : escaped;
    }
}
