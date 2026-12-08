package com.finpulse.dto;

import java.util.List;

public class AssistantDtos {
    public record AssistantRequest(String prompt) {}

    public record AssistantResponse(
            String reply,
            List<String> highlights,
            List<String> suggestedPrompts
    ) {}
}
