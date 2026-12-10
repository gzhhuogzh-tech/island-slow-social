package com.island.community.privatemessage.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SendPrivateMessageRequest(
        @NotBlank(message = "content 不能为空")
        @Size(max = 2000, message = "私聊消息最多 2000 个字符") String content,
        @Size(max = 64, message = "clientUuid 最多 64 个字符") String clientUuid) {
}
