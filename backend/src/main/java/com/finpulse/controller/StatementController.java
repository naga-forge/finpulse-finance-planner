package com.finpulse.controller;

import com.finpulse.dto.TransactionDtos;
import com.finpulse.service.StatementParserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/import")
public class StatementController {

    private final StatementParserService parserService;

    public StatementController(StatementParserService parserService) {
        this.parserService = parserService;
    }

    @PostMapping("/parse-sms")
    public ResponseEntity<List<TransactionDtos.TransactionRequest>> parseSms(@RequestBody Map<String, String> body) {
        return ResponseEntity.ok(parserService.parseSmsText(body.getOrDefault("text", "")));
    }

    @PostMapping("/parse-csv")
    public ResponseEntity<List<TransactionDtos.TransactionRequest>> parseCsv(@RequestParam("file") MultipartFile file) {
        try {
            return ResponseEntity.ok(parserService.parseBankCsv(file.getInputStream()));
        } catch (Exception e) {
            throw new IllegalArgumentException("Failed to read CSV file: " + e.getMessage());
        }
    }

    @PostMapping("/confirm")
    public ResponseEntity<Map<String, Object>> confirm(@RequestBody List<TransactionDtos.TransactionRequest> items) {
        int count = parserService.confirmBulkImport(items);
        return ResponseEntity.ok(Map.of(
                "imported", count,
                "message", "Successfully imported " + count + " transaction(s) and updated budgets."
        ));
    }
}
