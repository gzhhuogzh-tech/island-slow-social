package com.island.community.penpal.dto;

import java.time.OffsetDateTime;

public record PenPalView(Long conversationId, String alias, OffsetDateTime lastLetterAt,
                         long onTheWay) {
}
