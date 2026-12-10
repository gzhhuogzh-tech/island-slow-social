package com.island.community.penpal.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.api.Items;
import com.island.common.support.BusinessNoGenerator;
import com.island.common.support.Times;
import com.island.community.penpal.domain.ConversationStatus;
import com.island.community.penpal.domain.PenLight;
import com.island.community.penpal.domain.PenLightStatus;
import com.island.community.penpal.domain.PrivateConversation;
import com.island.community.penpal.domain.PrivateMessage;
import com.island.community.penpal.domain.PrivateMessageStatus;
import com.island.community.penpal.dto.AcceptLightView;
import com.island.community.penpal.dto.IncomingLightView;
import com.island.community.penpal.dto.PenLetterCreateRequest;
import com.island.community.penpal.dto.PenLetterSentView;
import com.island.community.penpal.dto.PenLetterView;
import com.island.community.penpal.dto.PenLettersView;
import com.island.community.penpal.dto.PenLightRequest;
import com.island.community.penpal.dto.PenLightResultView;
import com.island.community.penpal.dto.PenPalView;
import com.island.community.penpal.repository.ConversationLastLetter;
import com.island.community.penpal.repository.ConversationUndeliveredCount;
import com.island.community.penpal.repository.PenLightRepository;
import com.island.community.penpal.repository.PrivateConversationRepository;
import com.island.community.penpal.repository.PrivateMessageRepository;
import com.island.community.relation.repository.UserBlockRepository;
import com.island.user.domain.AppUser;
import com.island.user.repository.AppUserRepository;
import com.island.user.service.RegisteredUserGuard;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class PenPalService {

    private static final String STATUS_PENDING = "pending";
    private static final String STATUS_MATCHED = "matched";
    private static final long MAX_ON_THE_WAY = Integer.MAX_VALUE;
    private static final int MAX_CONTENT_LENGTH = 5000;
    private static final int MAX_PAGE = 50;
    private static final int DELIVER_HOUR = 7;

    private final PenLightRepository lightRepository;
    private final PrivateConversationRepository conversationRepository;
    private final PrivateMessageRepository messageRepository;
    private final AppUserRepository userRepository;
    private final UserBlockRepository blockRepository;
    private final RegisteredUserGuard registeredUserGuard;
    private final BusinessNoGenerator noGenerator;
    private final PenPalNotifier notifier;

    @Transactional
    public PenLightResultView sendLight(Long userId, PenLightRequest request) {
        registeredUserGuard.requireRegistered(userId, "登录后才能递灯");
        String toUserNo = request.toUserNo() == null ? "" : request.toUserNo().trim();
        if (toUserNo.isEmpty()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "toUserNo 不能为空");
        }
        AppUser target = userRepository.findByUserNoAndDeletedAtIsNull(toUserNo)
                .filter(user -> !user.isDeleted())
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "岛号不存在"));
        Long targetUserId = target.getId();
        if (targetUserId.equals(userId)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "不能给自己递灯");
        }
        requireNotBlocked(userId, targetUserId);
        Long low = Math.min(userId, targetUserId);
        Long high = Math.max(userId, targetUserId);
        if (conversationRepository.findByUserLowIdAndUserHighId(low, high).isPresent()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "已经是笔友了");
        }
        PenLight forward = lightRepository.findByFromUserIdAndToUserId(userId, targetUserId)
                .orElse(null);
        PenLight reverse = lightRepository.findByFromUserIdAndToUserId(targetUserId, userId)
                .orElse(null);

        // 对方先递灯且待回应：互相递灯即结为笔友。
        if (reverse != null && reverse.getStatus() == PenLightStatus.PENDING) {
            acceptLightRow(forward, userId, targetUserId);
            reverse.setStatus(PenLightStatus.ACCEPTED);
            reverse.setRespondedAt(Times.now());
            createConversationIfAbsent(low, high);
            notifier.notifyPenLightAfterCommit(targetUserId);
            return new PenLightResultView(STATUS_MATCHED);
        }
        if (forward != null) {
            if (forward.getStatus() == PenLightStatus.PENDING) {
                return new PenLightResultView(STATUS_PENDING);
            }
            if (forward.getStatus() == PenLightStatus.ACCEPTED) {
                createConversationIfAbsent(low, high);
                return new PenLightResultView(STATUS_MATCHED);
            }
            // 之前被婉拒：重新递一次灯。
            forward.setStatus(PenLightStatus.PENDING);
            forward.setRespondedAt(null);
            notifier.notifyPenLightAfterCommit(targetUserId);
            return new PenLightResultView(STATUS_PENDING);
        }
        lightRepository.save(new PenLight(userId, targetUserId));
        notifier.notifyPenLightAfterCommit(targetUserId);
        return new PenLightResultView(STATUS_PENDING);
    }

    @Transactional(readOnly = true)
    public Items<IncomingLightView> incomingLights(Long userId) {
        registeredUserGuard.requireRegistered(userId, "登录后才能使用笔友信箱");
        List<IncomingLightView> items = lightRepository
                .findByToUserIdAndStatusOrderByCreatedAtAscIdAsc(userId, PenLightStatus.PENDING)
                .stream()
                .map(light -> new IncomingLightView(light.getId(), Times.toOffset(light.getCreatedAt())))
                .toList();
        return Items.of(items);
    }

    @Transactional
    public AcceptLightView acceptLight(Long userId, Long lightId) {
        registeredUserGuard.requireRegistered(userId, "登录后才能接灯");
        PenLight light = lightRepository.findById(lightId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "这盏灯不存在"));
        if (!userId.equals(light.getToUserId())) {
            throw new ApiException(ErrorCode.FORBIDDEN, "只能回应递给自己的灯");
        }
        requireNotBlocked(userId, light.getFromUserId());
        Long low = Math.min(light.getFromUserId(), light.getToUserId());
        Long high = Math.max(light.getFromUserId(), light.getToUserId());
        if (light.getStatus() == PenLightStatus.DECLINED) {
            throw new ApiException(ErrorCode.CONFLICT, "这盏灯已经处理过了");
        }
        PrivateConversation conversation = createConversationIfAbsent(low, high);
        if (light.getStatus() == PenLightStatus.PENDING) {
            light.setStatus(PenLightStatus.ACCEPTED);
            light.setRespondedAt(Times.now());
        }
        return new AcceptLightView(conversation.getId());
    }

    @Transactional
    public void declineLight(Long userId, Long lightId) {
        registeredUserGuard.requireRegistered(userId, "登录后才能使用笔友信箱");
        PenLight light = lightRepository.findById(lightId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "这盏灯不存在"));
        if (!userId.equals(light.getToUserId())) {
            throw new ApiException(ErrorCode.FORBIDDEN, "只能回应递给自己的灯");
        }
        if (light.getStatus() == PenLightStatus.PENDING) {
            light.setStatus(PenLightStatus.DECLINED);
            light.setRespondedAt(Times.now());
        }
    }

    @Transactional(readOnly = true)
    public Items<PenPalView> pens(Long userId) {
        registeredUserGuard.requireRegistered(userId, "登录后才能使用笔友信箱");
        List<PrivateConversation> conversations = conversationRepository
                .findMine(userId, ConversationStatus.ACTIVE);
        if (conversations.isEmpty()) {
            return Items.of(List.of());
        }
        List<Long> conversationIds = conversations.stream()
                .map(PrivateConversation::getId).toList();
        LocalDateTime now = Times.now();
        Map<Long, LocalDateTime> lastLetters = new HashMap<>();
        for (ConversationLastLetter row : messageRepository.findLastLetterAt(conversationIds,
                PrivateMessageStatus.NORMAL, now)) {
            lastLetters.put(row.conversationId(), row.lastLetterAt());
        }
        Map<Long, Long> onTheWay = new HashMap<>();
        for (ConversationUndeliveredCount row : messageRepository.countUndelivered(
                conversationIds, userId, PrivateMessageStatus.NORMAL, now)) {
            onTheWay.put(row.conversationId(), row.total());
        }
        Set<Long> otherUserIds = new LinkedHashSet<>();
        conversations.forEach(conversation -> otherUserIds.add(conversation.otherUserId(userId)));
        Map<Long, String> aliases = new HashMap<>();
        userRepository.findAllById(otherUserIds)
                .forEach(user -> aliases.put(user.getId(), user.getNickname()));
        List<PenPalView> items = new ArrayList<>();
        for (PrivateConversation conversation : conversations) {
            Long otherUserId = conversation.otherUserId(userId);
            items.add(new PenPalView(conversation.getId(), aliases.get(otherUserId),
                    Times.toOffset(lastLetters.get(conversation.getId())),
                    Math.min(onTheWay.getOrDefault(conversation.getId(), 0L), MAX_ON_THE_WAY)));
        }
        return Items.of(items);
    }

    @Transactional
    public PenLetterSentView sendLetter(Long userId, Long conversationId,
                                        PenLetterCreateRequest request) {
        registeredUserGuard.requireRegistered(userId, "登录后才能寄信");
        PrivateConversation conversation = requireMember(userId, conversationId);
        if (conversation.getStatus() != ConversationStatus.ACTIVE) {
            throw new ApiException(ErrorCode.FORBIDDEN, "这段笔友关系已经结束");
        }
        requireNotBlocked(userId, conversation.otherUserId(userId));
        String content = request.content() == null ? "" : request.content().trim();
        if (content.isEmpty()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "content 不能为空");
        }
        if (content.length() > MAX_CONTENT_LENGTH) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "content 最多 5000 个字符");
        }
        String clientUuid = normalizeClientUuid(request.clientUuid());
        if (clientUuid != null) {
            PrivateMessage existing = messageRepository
                    .findByConversationIdAndSenderIdAndClientUuid(conversationId, userId, clientUuid)
                    .orElse(null);
            if (existing != null) {
                return new PenLetterSentView(existing.getId(),
                        Times.toOffset(existing.getDeliverAt()));
            }
        }
        // 每自然日只能寄一封（按服务器时区）。
        long sentToday = messageRepository.countSentSince(conversationId, userId,
                PrivateMessageStatus.NORMAL, Times.today().atStartOfDay());
        if (sentToday >= 1) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "今天已经寄过一封了，明天再写");
        }
        LocalDateTime deliverAt = Times.today().plusDays(1).atTime(DELIVER_HOUR, 0);
        Integer maxSeqNo = messageRepository.maxSeqNo(conversationId);
        int seqNo = (maxSeqNo == null ? 0 : maxSeqNo) + 1;
        PrivateMessage message = new PrivateMessage(conversationId, userId, clientUuid, seqNo,
                content, deliverAt);
        messageRepository.save(message);
        conversation.setLastMessageAt(Times.now());
        return new PenLetterSentView(message.getId(), Times.toOffset(message.getDeliverAt()));
    }

    @Transactional(readOnly = true)
    public PenLettersView letters(Long userId, Long conversationId, int limit) {
        registeredUserGuard.requireRegistered(userId, "登录后才能看信");
        PrivateConversation conversation = requireMember(userId, conversationId);
        int size = Math.max(1, Math.min(limit, MAX_PAGE));
        LocalDateTime now = Times.now();
        Slice<PrivateMessage> slice = messageRepository.findDelivered(conversationId,
                PrivateMessageStatus.NORMAL, now, PageRequest.of(0, size));
        List<PenLetterView> items = slice.getContent().stream()
                .map(message -> new PenLetterView(message.getId(),
                        userId.equals(message.getSenderId()), message.getContent(),
                        Times.toOffset(message.getDeliverAt()),
                        message.getReadLightAt() != null))
                .toList();
        long onTheWay = messageRepository.countUndelivered(List.of(conversation.getId()), userId,
                PrivateMessageStatus.NORMAL, now).stream()
                .mapToLong(ConversationUndeliveredCount::total)
                .sum();
        return new PenLettersView(items, onTheWay);
    }

    @Transactional
    public void lightLetter(Long userId, Long letterId) {
        registeredUserGuard.requireRegistered(userId, "登录后才能点亮微光");
        PrivateMessage message = messageRepository.findById(letterId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "信不存在"));
        PrivateConversation conversation = conversationRepository
                .findById(message.getConversationId())
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "会话不存在"));
        if (!conversation.involves(userId)) {
            throw new ApiException(ErrorCode.FORBIDDEN, "无权限");
        }
        if (userId.equals(message.getSenderId())) {
            throw new ApiException(ErrorCode.FORBIDDEN, "只能给收到的信点亮");
        }
        requireNotBlocked(userId, conversation.otherUserId(userId));
        if (!message.isDelivered(Times.now())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "信还没到");
        }
        if (message.getReadLightAt() == null) {
            message.setReadLightAt(Times.now());
        }
    }

    private PrivateConversation requireMember(Long userId, Long conversationId) {
        PrivateConversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "会话不存在"));
        if (!conversation.involves(userId)) {
            throw new ApiException(ErrorCode.FORBIDDEN, "无权限");
        }
        return conversation;
    }

    private void requireNotBlocked(Long userA, Long userB) {
        if (userB != null && blockRepository.isBlockedEitherDirection(userA, userB)) {
            throw new ApiException(ErrorCode.FORBIDDEN, "无权限");
        }
    }

    private PenLight acceptLightRow(PenLight light, Long fromUserId, Long toUserId) {
        PenLight target = light;
        if (target == null) {
            target = new PenLight(fromUserId, toUserId);
            lightRepository.save(target);
        }
        target.setStatus(PenLightStatus.ACCEPTED);
        target.setRespondedAt(Times.now());
        return target;
    }

    private PrivateConversation createConversationIfAbsent(Long userLowId, Long userHighId) {
        return conversationRepository.findByUserLowIdAndUserHighId(userLowId, userHighId)
                .orElseGet(() -> {
                    PrivateConversation conversation = new PrivateConversation(
                            noGenerator.temporary(), userLowId, userHighId);
                    conversationRepository.saveAndFlush(conversation);
                    conversation.setConversationNo(
                            noGenerator.format("ISL-C-", conversation.getId()));
                    return conversation;
                });
    }

    private String normalizeClientUuid(String clientUuid) {
        return clientUuid == null || clientUuid.isBlank() ? null : clientUuid.trim();
    }
}
