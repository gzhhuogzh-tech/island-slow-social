package com.island.community.notification.dto;

import java.time.OffsetDateTime;

public record NotificationItem(Long id, String type, String actorAlias, String actorAvatarUrl,
                               Long postId, String postTitle, boolean isRead,
                               OffsetDateTime createdAt) {
}
