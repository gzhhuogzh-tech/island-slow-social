package com.island.community.penpal.repository;

import java.time.LocalDateTime;

public record ConversationLastLetter(Long conversationId, LocalDateTime lastLetterAt) {
}
