package com.island.self.letter.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record LetterCreateRequest(
        @NotBlank(message = "content 不能为空")
        @Size(max = 2000, message = "content 最多 2000 个字符") String content,
        @NotNull(message = "days 不能为空") Integer days) {
}
