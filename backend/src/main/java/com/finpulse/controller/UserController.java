package com.finpulse.controller;

import com.finpulse.dto.UserDtos;
import com.finpulse.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public ResponseEntity<UserDtos.UserProfileDto> me() {
        return ResponseEntity.ok(userService.toDto(userService.getCurrentUser()));
    }

    @PutMapping("/me")
    public ResponseEntity<UserDtos.UserProfileDto> updateProfile(@Valid @RequestBody UserDtos.UpdateProfileRequest req) {
        return ResponseEntity.ok(userService.updateProfile(req));
    }

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(@Valid @RequestBody UserDtos.ChangePasswordRequest req) {
        userService.changePassword(req);
        return ResponseEntity.ok(Map.of("message", "Password changed successfully"));
    }
}
