package com.finpulse.controller;

import com.finpulse.entity.Notification;
import com.finpulse.entity.User;
import com.finpulse.repository.NotificationRepository;
import com.finpulse.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;
    private final UserService userService;

    public NotificationController(NotificationRepository notificationRepository, UserService userService) {
        this.notificationRepository = notificationRepository;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> list() {
        User user = userService.getCurrentUser();
        List<Notification> items = notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        long unreadCount = notificationRepository.countByUserIdAndReadFalse(user.getId());
        return ResponseEntity.ok(Map.of("items", items, "unreadCount", unreadCount));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<Notification> markRead(@PathVariable Long id) {
        User user = userService.getCurrentUser();
        Notification n = notificationRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Notification not found"));
        n.setRead(true);
        return ResponseEntity.ok(notificationRepository.save(n));
    }

    @PostMapping("/read-all")
    public ResponseEntity<Map<String, String>> markAllRead() {
        User user = userService.getCurrentUser();
        List<Notification> items = notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        items.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(items);
        return ResponseEntity.ok(Map.of("message", "All notifications marked as read"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        User user = userService.getCurrentUser();
        Notification n = notificationRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Notification not found"));
        notificationRepository.delete(n);
        return ResponseEntity.ok(Map.of("message", "Notification deleted"));
    }
}
