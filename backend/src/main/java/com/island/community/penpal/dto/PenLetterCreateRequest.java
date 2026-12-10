package com.island.community.penpal.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PenLetterCreateRequest(
        @NotBlank(message = "content 不能为空")
        @Size(max = 5000, message = "content 最多 5000 个字符") String content,
        @Size(max = 64, message = "clientUuid 最多 64 个字符") String clientUuid) {
}
