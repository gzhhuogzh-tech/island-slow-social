package com.island.community.comment.dto;

import java.time.OffsetDateTime;

public record PostCommentItem(Long id, String content, String userAlias, String avatarUrl,
                              boolean isMine, Long parentId, String parentAlias,
                              OffsetDateTime createdAt) {
}
