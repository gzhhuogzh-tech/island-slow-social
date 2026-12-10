package com.island.user.dto;

import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @Size(max = 50, message = "昵称最多 50 个字符") String nickname,
        @Size(max = 255, message = "简介最多 255 个字符") String bio) {
}
