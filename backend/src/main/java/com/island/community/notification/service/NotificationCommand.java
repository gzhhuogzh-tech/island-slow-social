package com.island.community.notification.service;

import com.island.community.notification.domain.NotificationType;

/**
 * 一条待写入的通知。actorId 为空表示系统事件（审核）。
 */
public record NotificationCommand(Long userId, NotificationType type, Long actorId,
                                 Long postId, String titleSnapshot) {
}
