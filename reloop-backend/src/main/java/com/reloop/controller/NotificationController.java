package com.reloop.controller;

import com.reloop.dto.CommonDto.MessageResponse;
import com.reloop.dto.CommonDto.NotificationResponse;
import com.reloop.security.AuthUser;
import com.reloop.service.NotificationService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications")
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public List<NotificationResponse> list(@AuthenticationPrincipal AuthUser user) {
        return notificationService.latest(user.id());
    }

    @GetMapping("/unread-count")
    public Map<String, Long> unread(@AuthenticationPrincipal AuthUser user) {
        return Map.of("count", notificationService.unreadCount(user.id()));
    }

    @PatchMapping("/{id}/read")
    public MessageResponse read(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        notificationService.markRead(user.id(), id);
        return new MessageResponse("Marked as read");
    }

    @PatchMapping("/read-all")
    public MessageResponse readAll(@AuthenticationPrincipal AuthUser user) {
        notificationService.markAllRead(user.id());
        return new MessageResponse("All notifications marked as read");
    }
}
