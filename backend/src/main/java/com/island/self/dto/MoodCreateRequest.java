package com.island.self.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MoodCreateRequest(
        @NotBlank(message = "clientUuid 不能为空")
        @Size(max = 64, message = "clientUuid 最多 64 个字符") String clientUuid,
        @NotBlank(message = "moodCode 不能为空") String moodCode,
        @Min(value = 1, message = "intensity 范围 1-100")
        @Max(value = 100, message = "intensity 范围 1-100") Integer intensity,
        @Size(max = 255, message = "note 最多 255 个字符") String note) {
}
