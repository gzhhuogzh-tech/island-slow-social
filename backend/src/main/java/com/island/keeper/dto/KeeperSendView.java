package com.island.keeper.dto;

/**
 * 用户发一条消息后的回执：人工接待时 reply 为空、waiting=true，客户端轮询 history 拿守岛人的回复。
 */
public record KeeperSendView(KeeperUserMessageView userMessage, KeeperReplyView reply,
                             int riskLevel, boolean blocked, KeeperHotlineView hotline,
                             boolean waiting, int serviceMode) {
}
