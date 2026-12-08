package com.finpulse.controller;

import com.finpulse.dto.GoalDtos;
import com.finpulse.service.GoalService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/goals")
public class GoalController {

    private final GoalService goalService;

    public GoalController(GoalService goalService) {
        this.goalService = goalService;
    }

    @GetMapping
    public ResponseEntity<List<GoalDtos.GoalViewDto>> list() {
        return ResponseEntity.ok(goalService.listGoals());
    }

    @PostMapping
    public ResponseEntity<GoalDtos.GoalViewDto> create(@Valid @RequestBody GoalDtos.GoalRequest req) {
        return ResponseEntity.ok(goalService.createGoal(req));
    }

    @PutMapping("/{id}")
    public ResponseEntity<GoalDtos.GoalViewDto> update(@PathVariable Long id, @Valid @RequestBody GoalDtos.GoalRequest req) {
        return ResponseEntity.ok(goalService.updateGoal(id, req));
    }

    @PostMapping("/{id}/contribute")
    public ResponseEntity<GoalDtos.GoalViewDto> contribute(
            @PathVariable Long id,
            @Valid @RequestBody GoalDtos.GoalContributeRequest req) {
        return ResponseEntity.ok(goalService.contribute(id, req.amount()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        goalService.deleteGoal(id);
        return ResponseEntity.ok(Map.of("message", "Savings goal deleted"));
    }
}
