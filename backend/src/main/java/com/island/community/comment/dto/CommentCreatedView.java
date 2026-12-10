package com.island.community.comment.dto;

import java.time.OffsetDateTime;

public record CommentCreatedView(Long id, String content, String userAlias, String avatarUrl,
                                 Long parentId, OffsetDateTime createdAt) {
}
