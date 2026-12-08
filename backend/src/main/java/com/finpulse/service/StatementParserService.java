package com.finpulse.service;

import com.finpulse.dto.TransactionDtos;
import com.finpulse.entity.Transaction;
import com.finpulse.entity.User;
import com.finpulse.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class StatementParserService {

    private static final Pattern AMOUNT_PATTERN = Pattern.compile(
            "(?:rs\\.?|inr|₹)\\s*([0-9,]+(?:\\.[0-9]{1,2})?)", Pattern.CASE_INSENSITIVE);
    private static final Pattern DATE_PATTERN = Pattern.compile(
            "(\\d{4}-\\d{2}-\\d{2}|\\d{2}[-/]\\d{2}[-/]\\d{2,4})");
    private static final Pattern MERCHANT_PATTERN = Pattern.compile(
            "(?:to|at|from|info|vpa|by)\\s+([A-Za-z0-9@._\\-\\s]{2,35}?)(?:\\s+(?:on|via|ref|upi|avl|bal)|[.,;]|$)",
            Pattern.CASE_INSENSITIVE);

    private final TransactionRepository transactionRepository;
    private final BudgetService budgetService;
    private final UserService userService;

    public StatementParserService(
            TransactionRepository transactionRepository,
            BudgetService budgetService,
            UserService userService) {
        this.transactionRepository = transactionRepository;
        this.budgetService = budgetService;
        this.userService = userService;
    }

    public List<TransactionDtos.TransactionRequest> parseSmsText(String rawText) {
        if (rawText == null || rawText.isBlank()) {
            return List.of();
        }
        String[] lines = rawText.split("\\r?\\n");
        List<TransactionDtos.TransactionRequest> parsed = new ArrayList<>();

        for (String line : lines) {
            String trimmed = line.trim();
            if (trimmed.isEmpty()) continue;

            Matcher amtMatcher = AMOUNT_PATTERN.matcher(trimmed);
            if (!amtMatcher.find()) continue;

            BigDecimal amount = parseAmount(amtMatcher.group(1));
            if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) continue;

            String lower = trimmed.toLowerCase();
            String type = (lower.contains("credited") || lower.contains("received") || lower.contains("deposited") || lower.contains("cr "))
                    && !lower.contains("debited")
                    ? "INCOME"
                    : "EXPENSE";

            LocalDate date = extractDate(trimmed);
            String paymentMethod = detectPaymentMethod(lower);
            String merchant = extractMerchant(trimmed);
            String category = categorize(lower + " " + merchant.toLowerCase(), type);

            parsed.add(new TransactionDtos.TransactionRequest(
                    type,
                    amount,
                    category,
                    merchant.isEmpty() ? paymentMethod + " Transfer" : merchant,
                    paymentMethod,
                    date,
                    trimmed.length() > 140 ? trimmed.substring(0, 140) : trimmed,
                    false,
                    "NONE",
                    null
            ));
        }
        return parsed;
    }

    public List<TransactionDtos.TransactionRequest> parseBankCsv(InputStream inputStream) {
        List<TransactionDtos.TransactionRequest> parsed = new ArrayList<>();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(inputStream, StandardCharsets.UTF_8))) {
            String headerLine = reader.readLine();
            if (headerLine == null) return parsed;

            String[] headers = splitCsvLine(headerLine);
            int dateIdx = findCol(headers, "date", "txn date", "value date", "transaction date");
            int descIdx = findCol(headers, "narration", "description", "particulars", "remarks", "details", "merchant");
            int debitIdx = findCol(headers, "debit", "withdrawal", "dr", "debit amount");
            int creditIdx = findCol(headers, "credit", "deposit", "cr", "credit amount");
            int amountIdx = findCol(headers, "amount", "txn amount");
            int typeIdx = findCol(headers, "type", "dr/cr");

            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isBlank()) continue;
                String[] cols = splitCsvLine(line);
                if (cols.length < 2) continue;

                LocalDate date = dateIdx >= 0 && dateIdx < cols.length ? parseFlexibleDate(cols[dateIdx]) : LocalDate.now();
                String desc = descIdx >= 0 && descIdx < cols.length ? cols[descIdx].trim() : "Bank Transaction";

                String type = "EXPENSE";
                BigDecimal amount = null;

                if (debitIdx >= 0 && creditIdx >= 0 && debitIdx < cols.length && creditIdx < cols.length) {
                    BigDecimal dr = parseAmount(cols[debitIdx]);
                    BigDecimal cr = parseAmount(cols[creditIdx]);
                    if (cr != null && cr.compareTo(BigDecimal.ZERO) > 0) {
                        type = "INCOME";
                        amount = cr;
                    } else if (dr != null && dr.compareTo(BigDecimal.ZERO) > 0) {
                        type = "EXPENSE";
                        amount = dr;
                    }
                } else if (amountIdx >= 0 && amountIdx < cols.length) {
                    amount = parseAmount(cols[amountIdx]);
                    if (typeIdx >= 0 && typeIdx < cols.length) {
                        String t = cols[typeIdx].trim().toUpperCase();
                        if (t.contains("CR") || t.contains("INC")) type = "INCOME";
                    } else if (desc.toLowerCase().contains("credit") || desc.toLowerCase().contains("salary")) {
                        type = "INCOME";
                    }
                }

                if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) continue;

                String lowerDesc = desc.toLowerCase();
                String paymentMethod = detectPaymentMethod(lowerDesc);
                String category = categorize(lowerDesc, type);
                String source = desc.length() > 60 ? desc.substring(0, 60) : desc;

                parsed.add(new TransactionDtos.TransactionRequest(
                        type,
                        amount,
                        category,
                        source,
                        paymentMethod,
                        date,
                        "Auto-imported from statement",
                        false,
                        "NONE",
                        null
                ));
            }
        } catch (Exception e) {
            throw new IllegalArgumentException("Could not parse bank statement CSV: " + e.getMessage());
        }
        return parsed;
    }

    public int confirmBulkImport(List<TransactionDtos.TransactionRequest> items) {
        User user = userService.getCurrentUser();
        List<Transaction> toSave = new ArrayList<>();
        for (TransactionDtos.TransactionRequest req : items) {
            Transaction tx = new Transaction();
            tx.setUser(user);
            tx.setType(req.type().trim().toUpperCase());
            tx.setAmount(req.amount());
            tx.setCategory(req.category().trim());
            tx.setSource(req.source());
            tx.setPaymentMethod(req.paymentMethod() != null ? req.paymentMethod().toUpperCase() : "UPI");
            tx.setTransactionDate(req.transactionDate() != null ? req.transactionDate() : LocalDate.now());
            tx.setNotes(req.notes() != null ? req.notes() : "");
            tx.setRecurring(req.recurring());
            tx.setRecurringFrequency(req.recurringFrequency() != null ? req.recurringFrequency() : "NONE");
            toSave.add(tx);
        }
        List<Transaction> saved = transactionRepository.saveAll(toSave);
        saved.stream()
                .filter(t -> "EXPENSE".equalsIgnoreCase(t.getType()))
                .forEach(t -> budgetService.checkAndNotifyBudgetThresholds(user, t.getCategory(), t.getTransactionDate()));
        return saved.size();
    }

    private String detectPaymentMethod(String lower) {
        if (lower.contains("upi") || lower.contains("gpay") || lower.contains("phonepe")
                || lower.contains("paytm") || lower.contains("bhim") || lower.contains("@")) {
            return "UPI";
        }
        if (lower.contains("neft") || lower.contains("imps") || lower.contains("rtgs") || lower.contains("netbanking")) {
            return "NET_BANKING";
        }
        if (lower.contains("card") || lower.contains("pos ") || lower.contains("visa") || lower.contains("mastercard")) {
            return "CARD";
        }
        if (lower.contains("atm") || lower.contains("cash")) {
            return "CASH";
        }
        return "BANK_TRANSFER";
    }

    private String categorize(String text, String type) {
        if ("INCOME".equalsIgnoreCase(type)) {
            if (text.contains("salary") || text.contains("payroll") || text.contains("stipend")) return "Salary";
            if (text.contains("freelance") || text.contains("upwork") || text.contains("fiverr")) return "Freelancing";
            if (text.contains("scholarship") || text.contains("grant")) return "Scholarship";
            if (text.contains("dividend") || text.contains("interest")) return "Dividends";
            return "Others";
        }
        if (containsAny(text, "swiggy", "zomato", "blinkit", "zepto", "bigbasket", "instamart", "dominos", "kfc", "mcdonald", "starbucks", "cafe", "restaurant", "dmart", "grocery", "food")) {
            return "Food";
        }
        if (containsAny(text, "uber", "ola", "rapido", "metro", "irctc", "redbus", "petrol", "diesel", "hpcl", "bpcl", "iocl", "fastag", "indigo", "cab", "fuel")) {
            return "Transportation";
        }
        if (containsAny(text, "amazon", "flipkart", "myntra", "ajio", "nykaa", "meesho", "croma", "decathlon", "zara", "shopping")) {
            return "Shopping";
        }
        if (containsAny(text, "netflix", "spotify", "hotstar", "prime", "bookmyshow", "pvr", "inox", "steam", "youtube")) {
            return "Entertainment";
        }
        if (containsAny(text, "apollo", "pharmeasy", "1mg", "netmeds", "medplus", "hospital", "clinic", "pharmacy", "dental", "medical")) {
            return "Healthcare";
        }
        if (containsAny(text, "udemy", "coursera", "college", "university", "tuition", "exam", "books", "scaler")) {
            return "Education";
        }
        if (containsAny(text, "airtel", "jio", "vodafone", "bsnl", "bescom", "electricity", "water", "gas", "broadband", "rent", "emi", "bill")) {
            return "Bills";
        }
        return "Others";
    }

    private boolean containsAny(String text, String... keywords) {
        for (String k : keywords) {
            if (text.contains(k)) return true;
        }
        return false;
    }

    private String extractMerchant(String line) {
        Matcher m = MERCHANT_PATTERN.matcher(line);
        if (m.find()) {
            return m.group(1).trim();
        }
        return "";
    }

    private LocalDate extractDate(String line) {
        Matcher m = DATE_PATTERN.matcher(line);
        if (m.find()) {
            return parseFlexibleDate(m.group(1));
        }
        return LocalDate.now();
    }

    private LocalDate parseFlexibleDate(String raw) {
        if (raw == null || raw.isBlank()) return LocalDate.now();
        String s = raw.trim().replace("/", "-");
        List<DateTimeFormatter> formatters = List.of(
                DateTimeFormatter.ofPattern("yyyy-MM-dd"),
                DateTimeFormatter.ofPattern("dd-MM-yyyy"),
                DateTimeFormatter.ofPattern("dd-MM-yy")
        );
        for (DateTimeFormatter f : formatters) {
            try {
                return LocalDate.parse(s, f);
            } catch (Exception ignored) {}
        }
        return LocalDate.now();
    }

    private BigDecimal parseAmount(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String cleaned = raw.replaceAll("[^0-9.]", "");
        if (cleaned.isEmpty()) return null;
        try {
            return new BigDecimal(cleaned);
        } catch (Exception e) {
            return null;
        }
    }

    private int findCol(String[] headers, String... names) {
        for (int i = 0; i < headers.length; i++) {
            String h = headers[i].trim().toLowerCase().replace("\"", "");
            for (String n : names) {
                if (h.equals(n) || h.contains(n)) return i;
            }
        }
        return -1;
    }

    private String[] splitCsvLine(String line) {
        return line.split(",(?=(?:[^\"]*\"[^\"]*\")*[^\"]*$)", -1);
    }
}
