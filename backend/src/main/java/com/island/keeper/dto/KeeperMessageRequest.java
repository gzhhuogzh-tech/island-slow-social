package com.island.keeper.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record KeeperMessageRequest(
        @NotBlank(message = "clientUuid 不能为空")
        @Size(max = 64, message = "clientUuid 最多 64 个字符") String clientUuid,
        @NotBlank(message = "content 不能为空")
        @Size(max = 4000, message = "content 最多 4000 个字符") String content) {
}
