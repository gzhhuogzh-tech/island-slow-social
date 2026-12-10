package com.island.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "loginName 不能为空")
        @Pattern(regexp = "^[A-Za-z0-9_]{4,32}$", message = "loginName 为 4–32 位字母、数字或下划线")
        String loginName,
        @NotBlank(message = "password 不能为空")
        @Size(min = 8, max = 64, message = "password 为 8–64 位")
        String password,
        @Size(max = 50, message = "昵称最多 50 个字符")
        String nickname) {
}
