package com.island.community.privatemessage.dto;

import jakarta.validation.constraints.NotBlank;

public record CreateConversationRequest(@NotBlank(message = "toUserNo 不能为空") String toUserNo) {
}
