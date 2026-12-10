package com.island.community.privatemessage.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.support.BusinessNoGenerator;
import com.island.common.support.Times;
import com.island.community.notification.domain.NotificationType;
import com.island.community.notification.service.NotificationCommand;
import com.island.community.notification.service.NotificationWriter;
import com.island.community.penpal.domain.ConversationStatus;
import com.island.community.penpal.domain.PrivateConversation;
import com.island.community.penpal.domain.PrivateMessage;
import com.island.community.penpal.domain.PrivateMessageStatus;
import com.island.community.penpal.repository.PrivateConversationRepository;
import com.island.community.penpal.repository.PrivateMessageRepository;
import com.island.community.privatemessage.dto.ConversationItem;
import com.island.community.privatemessage.dto.PrivateMessageItem;
import com.island.community.privatemessage.dto.SendPrivateMessageRequest;
import com.island.user.domain.AppUser;
import com.island.user.repository.AppUserRepository;
import com.island.user.repository.UserCredentialRepository;
import com.island.user.service.RegisteredUserGuard;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 即时私信：复用笔友的 private_conversation / private_message 表。
 * 即时消息把 deliver_at 设为当前时间（可见）；笔友慢信未到 deliver_at 前仍然不可见，两者共用一条会话。
 */
@Service
@RequiredArgsConstructor
public class PrivateMessageService {

    private final PrivateConversationRepository conversationRepository;
    private final PrivateMessageRepository messageRepository;
    private final AppUserRepository userRepository;
    private final UserCredentialRepository credentialRepository;
    private final RegisteredUserGuard registeredUserGuard;
    private final NotificationWriter notificationWriter;
    private final BusinessNoGenerator noGenerator;

    /** 按岛号打开（必要时创建）双人会话；只有注册账号能私聊，对方也必须是注册账号才收得到。 */
    @Transactional
    public ConversationItem open(Long userId, String toUserNo) {
        registeredUserGuard.requireRegistered(userId, "登录后才能私聊");
        AppUser target = userRepository.findByUserNoAndDeletedAtIsNull(
                        toUserNo == null ? "" : toUserNo.trim())
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "岛上没有这个人"));
        if (target.getId().equals(userId)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "不能和自己私聊");
        }
        if (!credentialRepository.existsByUserId(target.getId())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "对方还没有登录过这座岛，暂时收不到私信");
        }
        long low = Math.min(userId, target.getId());
        long high = Math.max(userId, target.getId());
        PrivateConversation conversation = conversationRepository
                .findByUserLowIdAndUserHighId(low, high)
                .orElseGet(() -> {
                    PrivateConversation created = new PrivateConversation(noGenerator.temporary(), low, high);
                    conversationRepository.saveAndFlush(created);
                    created.setConversationNo(noGenerator.format("ISL-C-", created.getId()));
                    return conversationRepository.save(created);
                });
        return toItem(conversation, target);
    }

    @Transactional(readOnly = true)
    public List<ConversationItem> list(Long userId) {
        registeredUserGuard.requireRegistered(userId, "登录后才能看私信");
        return conversationRepository.findMineOrdered(userId).stream()
                .map(conversation -> {
                    AppUser peer = userRepository.findById(conversation.otherUserId(userId)).orElse(null);
                    return toItem(conversation, peer);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PrivateMessageItem> messages(Long userId, Long conversationId, int afterSeq) {
        PrivateConversation conversation = requireMember(userId, conversationId);
        LocalDateTime now = Times.now();
        return messageRepository
                .findVisibleAfterSeq(conversationId, Math.max(afterSeq, 0), now)
                .stream()
                .map(message -> new PrivateMessageItem(message.getId(), message.getSeqNo(),
                        message.getSenderId().equals(userId), message.getContent(),
                        Times.toOffset(message.getCreatedAt())))
                .toList();
    }

    @Transactional
    public PrivateMessageItem send(Long userId, Long conversationId, SendPrivateMessageRequest request) {
        registeredUserGuard.requireRegistered(userId, "登录后才能私聊");
        PrivateConversation conversation = requireMember(userId, conversationId);
        if (conversation.getStatus() != ConversationStatus.ACTIVE) {
            throw new ApiException(ErrorCode.CONFLICT, "这段私信已经关闭");
        }
        String content = request.content() == null ? "" : request.content().trim();
        if (content.isEmpty()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "说点什么再发。");
        }
        if (content.length() > 2000) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "私聊消息最多 2000 个字符");
        }
        String clientUuid = request.clientUuid();
        if (clientUuid == null || clientUuid.isBlank()) {
            clientUuid = noGenerator.temporary();
        } else {
            PrivateMessage existing = messageRepository
                    .findByConversationIdAndSenderIdAndClientUuid(conversationId, userId, clientUuid)
                    .orElse(null);
            if (existing != null) {
                return new PrivateMessageItem(existing.getId(), existing.getSeqNo(), true,
                        existing.getContent(), Times.toOffset(existing.getCreatedAt()));
            }
        }
        Integer maxSeq = messageRepository.maxSeqNo(conversationId);
        int seqNo = (maxSeq == null ? 0 : maxSeq) + 1;
        LocalDateTime now = Times.now();
        PrivateMessage message = new PrivateMessage(conversationId, userId, clientUuid, seqNo,
                content, now);
        message.setNotified(Boolean.TRUE);
        messageRepository.save(message);
        conversation.setLastMessageAt(now);
        conversationRepository.save(conversation);
        Long peerId = conversation.otherUserId(userId);
        notificationWriter.write(new NotificationCommand(peerId,
                NotificationType.PRIVATE_MESSAGE, userId, null, "有人给你留了一句话"));
        return new PrivateMessageItem(message.getId(), message.getSeqNo(), true,
                message.getContent(), Times.toOffset(message.getCreatedAt()));
    }

    private PrivateConversation requireMember(Long userId, Long conversationId) {
        PrivateConversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "会话不存在"));
        if (!conversation.involves(userId)) {
            throw new ApiException(ErrorCode.FORBIDDEN, "不在这个会话里");
        }
        return conversation;
    }

    private ConversationItem toItem(PrivateConversation conversation, AppUser peer) {
        List<PrivateMessage> last = messageRepository
                .findLastVisible(conversation.getId(), Times.now(), PageRequest.of(0, 1));
        return new ConversationItem(conversation.getId(), conversation.getConversationNo(),
                peer == null ? null : peer.getUserNo(),
                peer == null ? "岛民" : peer.getNickname(),
                peer == null ? null : peer.getAvatarUrl(),
                last.isEmpty() ? null : last.get(0).getContent(),
                conversation.getLastMessageAt() == null ? null
                        : Times.toOffset(conversation.getLastMessageAt()));
    }
}
