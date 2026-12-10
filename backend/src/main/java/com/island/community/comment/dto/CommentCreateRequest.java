package com.island.community.comment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CommentCreateRequest(
        @Size(max = 64, message = "clientUuid 最多 64 个字符") String clientUuid,
        Long parentId,
        @NotBlank(message = "留言不能为空")
        @Size(max = 300, message = "留言最多 300 个字符") String content) {
}
