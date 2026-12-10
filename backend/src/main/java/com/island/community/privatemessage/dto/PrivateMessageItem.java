package com.island.community.privatemessage.dto;

import java.time.OffsetDateTime;

public record PrivateMessageItem(Long id, int seqNo, boolean mine, String content,
                                 OffsetDateTime createdAt) {
}
