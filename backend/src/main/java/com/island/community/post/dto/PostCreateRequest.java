package com.island.community.post.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record PostCreateRequest(
        @Size(max = 64, message = "clientUuid 最多 64 个字符") String clientUuid,
        @NotNull(message = "postType 不能为空")
        @Min(value = 1, message = "postType 取 1 或 2")
        @Max(value = 2, message = "postType 取 1 或 2") Integer postType,
        @Size(max = 128, message = "title 最多 128 个字符") String title,
        String content,
        String stageReef,
        String stageAnchor,
        String stageCoast,
        @Size(max = 45, message = "quote 最多 45 个字符") String quote,
        Boolean isAnonymous,
        @Size(max = 3, message = "tagIds 最多 3 个") List<Long> tagIds,
        Boolean submit) {
}
