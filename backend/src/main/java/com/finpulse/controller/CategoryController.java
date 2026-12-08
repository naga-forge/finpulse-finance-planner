package com.finpulse.controller;

import com.finpulse.entity.CustomCategory;
import com.finpulse.entity.User;
import com.finpulse.repository.CustomCategoryRepository;
import com.finpulse.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private static final List<String> DEFAULT_EXPENSE_CATEGORIES = List.of(
            "Food", "Transportation", "Education", "Shopping", "Entertainment", "Healthcare", "Bills", "Others"
    );
    private static final List<String> DEFAULT_INCOME_CATEGORIES = List.of(
            "Salary", "Part-Time Job", "Freelancing", "Scholarship", "Allowance", "Dividends", "Others"
    );

    private final CustomCategoryRepository categoryRepository;
    private final UserService userService;

    public CategoryController(CustomCategoryRepository categoryRepository, UserService userService) {
        this.categoryRepository = categoryRepository;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> list() {
        User user = userService.getCurrentUser();
        List<CustomCategory> custom = categoryRepository.findByUserId(user.getId());
        return ResponseEntity.ok(Map.of(
                "defaultExpense", DEFAULT_EXPENSE_CATEGORIES,
                "defaultIncome", DEFAULT_INCOME_CATEGORIES,
                "custom", custom
        ));
    }

    @PostMapping
    public ResponseEntity<CustomCategory> create(@RequestBody Map<String, String> body) {
        User user = userService.getCurrentUser();
        String name = body.getOrDefault("name", "").trim();
        String type = body.getOrDefault("type", "EXPENSE").trim().toUpperCase();
        String color = body.getOrDefault("color", "#6366f1").trim();
        if (name.isEmpty()) {
            throw new IllegalArgumentException("Category name is required");
        }
        CustomCategory cc = new CustomCategory();
        cc.setUser(user);
        cc.setName(name);
        cc.setType(type);
        cc.setColor(color);
        return ResponseEntity.ok(categoryRepository.save(cc));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        User user = userService.getCurrentUser();
        CustomCategory cc = categoryRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Custom category not found"));
        categoryRepository.delete(cc);
        return ResponseEntity.ok(Map.of("message", "Category deleted"));
    }
}
