package com.finpulse.controller;

import com.finpulse.dto.AssistantDtos;
import com.finpulse.service.AssistantService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/assistant")
public class AssistantController {

    private final AssistantService assistantService;

    public AssistantController(AssistantService assistantService) {
        this.assistantService = assistantService;
    }

    @PostMapping("/ask")
    public ResponseEntity<AssistantDtos.AssistantResponse> ask(@RequestBody AssistantDtos.AssistantRequest req) {
        return ResponseEntity.ok(assistantService.answer(req.prompt()));
    }

    @GetMapping("/summary")
    public ResponseEntity<AssistantDtos.AssistantResponse> summary() {
        return ResponseEntity.ok(assistantService.answer("summary"));
    }
}
