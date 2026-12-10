package com.island.self.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

public record CareRecordStartRequest(
        @NotBlank(message = "clientUuid 不能为空")
        @Size(max = 64, message = "clientUuid 最多 64 个字符") String clientUuid,
        @NotNull(message = "activityId 不能为空") Long activityId,
        OffsetDateTime startedAt) {
}
