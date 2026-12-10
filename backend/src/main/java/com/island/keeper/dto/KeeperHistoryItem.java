package com.island.keeper.dto;

import java.time.OffsetDateTime;

public record KeeperHistoryItem(int seqNo, int role, String content, int finishStatus,
                                int riskLevel, boolean blocked, Long referencePostId,
                                OffsetDateTime createdAt) {
}
