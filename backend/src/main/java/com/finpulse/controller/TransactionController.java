package com.finpulse.controller;

import com.finpulse.dto.TransactionDtos;
import com.finpulse.entity.Transaction;
import com.finpulse.service.TransactionService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    @GetMapping
    public ResponseEntity<List<Transaction>> list(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year) {
        return ResponseEntity.ok(transactionService.listTransactions(type, category, search, startDate, endDate, month, year));
    }

    @GetMapping("/recurring")
    public ResponseEntity<List<Transaction>> listRecurring() {
        return ResponseEntity.ok(transactionService.listRecurring());
    }

    @PostMapping
    public ResponseEntity<Transaction> create(@Valid @RequestBody TransactionDtos.TransactionRequest req) {
        return ResponseEntity.ok(transactionService.create(req));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Transaction> update(@PathVariable Long id, @Valid @RequestBody TransactionDtos.TransactionRequest req) {
        return ResponseEntity.ok(transactionService.update(id, req));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        transactionService.delete(id);
        return ResponseEntity.ok(Map.of("message", "Transaction deleted"));
    }

    @GetMapping("/export/csv")
    public ResponseEntity<String> exportCsv() {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=finpulse-transactions.csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(transactionService.exportCsv());
    }

    @PostMapping("/import/csv")
    public ResponseEntity<Map<String, Object>> importCsv(@RequestParam("file") MultipartFile file) {
        try {
            int count = transactionService.importCsv(file.getInputStream());
            return ResponseEntity.ok(Map.of("imported", count, "message", "Imported " + count + " transactions"));
        } catch (Exception e) {
            throw new IllegalArgumentException("Could not import CSV: " + e.getMessage());
        }
    }
}
