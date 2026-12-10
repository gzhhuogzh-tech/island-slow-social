package com.island.community.notification.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.CursorPage;
import com.island.common.auth.CurrentUser;
import com.island.community.notification.dto.NotificationItem;
import com.island.community.notification.dto.UnreadCountView;
import com.island.community.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ApiResponse<CursorPage<NotificationItem>> list(@CurrentUser Long userId,
                                                          @RequestParam(required = false) Long cursor,
                                                          @RequestParam(defaultValue = "20") int limit) {
        return ApiResponse.ok(notificationService.list(userId, cursor, limit));
    }

    @GetMapping("/unread-count")
    public ApiResponse<UnreadCountView> unreadCount(@CurrentUser Long userId) {
        return ApiResponse.ok(notificationService.unreadCount(userId));
    }

    @PostMapping("/{id}/read")
    public ApiResponse<Void> markRead(@CurrentUser Long userId, @PathVariable Long id) {
        notificationService.markRead(userId, id);
        return ApiResponse.ok();
    }

    @PostMapping("/read-all")
    public ApiResponse<Void> markAllRead(@CurrentUser Long userId) {
        notificationService.markAllRead(userId);
        return ApiResponse.ok();
    }
}
