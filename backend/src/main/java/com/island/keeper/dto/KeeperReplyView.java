package com.island.keeper.dto;

public record KeeperReplyView(int seqNo, int role, String content, int finishStatus,
                              Long referencePostId) {
}
