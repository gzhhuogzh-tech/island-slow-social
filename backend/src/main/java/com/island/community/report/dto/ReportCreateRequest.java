package com.island.community.report.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ReportCreateRequest(
        @NotNull(message = "targetType 不能为空") Integer targetType,
        @NotNull(message = "targetId 不能为空") Long targetId,
        @NotBlank(message = "reasonCode 不能为空")
        @Size(max = 32, message = "reasonCode 最多 32 个字符") String reasonCode,
        @Size(max = 500, message = "description 最多 500 个字符") String description) {
}
