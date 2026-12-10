package com.island.self.letter.dto;

import java.time.OffsetDateTime;

public record LetterOpenView(Long id, String content, OffsetDateTime createdAt,
                             OffsetDateTime readAt) {
}
