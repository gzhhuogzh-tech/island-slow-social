package com.island.user.dto;

import jakarta.validation.constraints.Size;

public record GuestRequest(@Size(max = 50, message = "昵称最多 50 个字符") String nickname) {
}
