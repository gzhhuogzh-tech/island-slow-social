package com.island.community.privatemessage.dto;

import java.time.OffsetDateTime;

public record ConversationItem(Long id, String conversationNo, String peerUserNo,
                               String peerNickname, String peerAvatarUrl, String lastMessage,
                               OffsetDateTime lastMessageAt) {
}
