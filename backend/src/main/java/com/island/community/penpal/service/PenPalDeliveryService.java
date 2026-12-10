package com.island.community.penpal.service;

import com.island.common.support.Times;
import com.island.community.notification.domain.NotificationType;
import com.island.community.notification.repository.NotificationRepository;
import com.island.community.penpal.domain.PrivateConversation;
import com.island.community.penpal.domain.PrivateMessage;
import com.island.community.penpal.domain.PrivateMessageStatus;
import com.island.community.penpal.repository.PrivateConversationRepository;
import com.island.community.penpal.repository.PrivateMessageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 送达通知与 notified 标记同一事务：要么都成功，要么下一轮重扫，避免漏发或重发。
 */
@Service
@RequiredArgsConstructor
public class PenPalDeliveryService {

    private static final String PEN_LETTER_TITLE = "笔友的信到了";

    private final PrivateMessageRepository messageRepository;
    private final PrivateConversationRepository conversationRepository;
    private final NotificationRepository notificationRepository;

    @Transactional
    public boolean deliver(Long messageId) {
        PrivateMessage message = messageRepository.findById(messageId).orElse(null);
        if (message == null || Boolean.TRUE.equals(message.getNotified())
                || message.getDeliverAt() == null
                || message.getDeliverAt().isAfter(Times.now())) {
            return false;
        }
        PrivateConversation conversation = conversationRepository
                .findById(message.getConversationId()).orElse(null);
        if (conversation == null) {
            return false;
        }
        Long recipientId = conversation.otherUserId(message.getSenderId());
        notificationRepository.insertIgnore(recipientId, NotificationType.PEN_LETTER.code(),
                null, null, PEN_LETTER_TITLE, Times.now());
        message.setNotified(Boolean.TRUE);
        return true;
    }
}
