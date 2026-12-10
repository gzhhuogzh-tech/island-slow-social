package com.island.community.penpal.dto;

import java.time.OffsetDateTime;

public record PenLetterView(Long id, boolean mine, String content, OffsetDateTime deliverAt,
                            boolean readLight) {
}
