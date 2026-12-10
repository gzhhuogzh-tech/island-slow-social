package com.island.self.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record GlimmerCreateRequest(
        @NotBlank(message = "clientUuid 不能为空")
        @Size(max = 64, message = "clientUuid 最多 64 个字符") String clientUuid,
        @Size(max = 32, message = "capsuleCode 最多 32 个字符") String capsuleCode,
        @Size(max = 2000, message = "content 最多 2000 个字符") String content,
        String moodCode) {
}
