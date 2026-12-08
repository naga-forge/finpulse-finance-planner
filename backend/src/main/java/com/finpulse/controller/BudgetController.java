package com.finpulse.controller;

import com.finpulse.dto.BudgetDtos;
import com.finpulse.service.BudgetService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/budgets")
public class BudgetController {

    private final BudgetService budgetService;

    public BudgetController(BudgetService budgetService) {
        this.budgetService = budgetService;
    }

    @GetMapping
    public ResponseEntity<List<BudgetDtos.BudgetStatusDto>> list(
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year) {
        LocalDate now = LocalDate.now();
        int m = month != null ? month : now.getMonthValue();
        int y = year != null ? year : now.getYear();
        return ResponseEntity.ok(budgetService.getBudgetsForMonth(m, y));
    }

    @PostMapping
    public ResponseEntity<BudgetDtos.BudgetStatusDto> upsert(@Valid @RequestBody BudgetDtos.BudgetRequest req) {
        return ResponseEntity.ok(budgetService.upsertBudget(req));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        budgetService.deleteBudget(id);
        return ResponseEntity.ok(Map.of("message", "Budget deleted"));
    }
}
