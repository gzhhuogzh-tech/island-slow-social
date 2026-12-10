package com.island.community.penpal.dto;

import java.time.OffsetDateTime;

public record PenLetterSentView(Long id, OffsetDateTime deliverAt) {
}
