package com.island.keeper.dto;

import jakarta.validation.constraints.NotBlank;

public record KeeperSessionCreateRequest(@NotBlank(message = "mode 不能为空") String mode,
                                         Long moodRecordId) {
}
