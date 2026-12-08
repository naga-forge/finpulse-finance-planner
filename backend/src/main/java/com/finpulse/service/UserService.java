package com.finpulse.service;

import com.finpulse.dto.UserDtos;
import com.finpulse.entity.User;
import com.finpulse.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new IllegalArgumentException("Not authenticated");
        }
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new IllegalArgumentException("Authenticated user not found"));
    }

    public UserDtos.UserProfileDto toDto(User user) {
        return new UserDtos.UserProfileDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getCurrency(),
                user.getMonthlyIncomeBaseline(),
                user.getDailySpendLimit(),
                user.isOnboardingCompleted()
        );
    }

    public UserDtos.UserProfileDto updateProfile(UserDtos.UpdateProfileRequest req) {
        User user = getCurrentUser();
        user.setFullName(req.fullName().trim());
        if (req.currency() != null && !req.currency().isBlank()) {
            user.setCurrency(req.currency().trim().toUpperCase());
        }
        if (req.monthlyIncomeBaseline() != null && req.monthlyIncomeBaseline().compareTo(BigDecimal.ZERO) >= 0) {
            user.setMonthlyIncomeBaseline(req.monthlyIncomeBaseline());
        }
        if (req.dailySpendLimit() != null && req.dailySpendLimit().compareTo(BigDecimal.ZERO) > 0) {
            user.setDailySpendLimit(req.dailySpendLimit());
        }
        if (req.onboardingCompleted() != null) {
            user.setOnboardingCompleted(req.onboardingCompleted());
        }
        return toDto(userRepository.save(user));
    }

    public void changePassword(UserDtos.ChangePasswordRequest req) {
        User user = getCurrentUser();
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
    }
}
