package com.island.community.penpal.dto;

import jakarta.validation.constraints.NotBlank;

public record PenLightRequest(@NotBlank(message = "toUserNo 不能为空") String toUserNo) {
}
