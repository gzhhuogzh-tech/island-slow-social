package com.island.user.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "loginName 不能为空") String loginName,
        @NotBlank(message = "password 不能为空") String password) {
}
