package com.island.keeper.dto;

import java.time.OffsetDateTime;

public record KeeperUserMessageView(int seqNo, int role, String content, OffsetDateTime createdAt) {
}
