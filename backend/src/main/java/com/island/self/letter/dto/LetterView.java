package com.island.self.letter.dto;

import java.time.OffsetDateTime;

public record LetterView(Long id, long daysLeft, OffsetDateTime deliverAt,
                         String status, String content) {
}
