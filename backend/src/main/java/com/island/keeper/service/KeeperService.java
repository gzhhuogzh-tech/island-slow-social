package com.island.keeper.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.api.Items;
import com.island.common.support.BusinessNoGenerator;
import com.island.common.support.Times;
import com.island.keeper.domain.AiKeeperMessage;
import com.island.keeper.domain.AiKeeperSession;
import com.island.keeper.domain.KeeperMessageRole;
import com.island.keeper.domain.KeeperMode;
import com.island.keeper.dto.KeeperHistoryItem;
import com.island.keeper.dto.KeeperHotlineView;
import com.island.keeper.dto.KeeperMessageRequest;
import com.island.keeper.dto.KeeperReplyView;
import com.island.keeper.dto.KeeperSendView;
import com.island.keeper.dto.KeeperSessionCreateRequest;
import com.island.keeper.dto.KeeperSessionView;
import com.island.keeper.dto.KeeperUserMessageView;
import com.island.keeper.repository.AiKeeperMessageRepository;
import com.island.keeper.repository.AiKeeperSessionRepository;
import com.island.self.mood.repository.SelfMoodRecordRepository;
import com.island.safety.domain.SafetyEventSource;
import com.island.safety.domain.SafetyHotline;
import com.island.safety.dto.SafetyMatch;
import com.island.safety.service.SafetyEventService;
import com.island.safety.service.SafetyRuleService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * 守岛人会话：全部由后台管理员真人回复，不再生成 AI 内容。
 * 数据表仍保留 service_mode 字段（历史数据兼容），新会话一律为「待接入」。
 */
@Service
@RequiredArgsConstructor
public class KeeperService {

    /** 用户说出第一句后，系统先给一句“我在”，避免干等。 */
    private static final String WAITING_ACK = "我在。先坐一会儿，我慢慢看。";

    private final AiKeeperSessionRepository sessionRepository;
    private final AiKeeperMessageRepository messageRepository;
    private final SelfMoodRecordRepository moodRepository;
    private final SafetyRuleService safetyRuleService;
    private final SafetyEventService safetyEventService;
    private final BusinessNoGenerator noGenerator;

    @Transactional
    public KeeperSessionView createSession(Long userId, KeeperSessionCreateRequest request) {
        KeeperMode mode = parseMode(request.mode());
        if (request.moodRecordId() != null) {
            moodRepository.findByIdAndUserIdAndDeletedAtIsNull(request.moodRecordId(), userId)
                    .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "海况记录不存在"));
        }
        // 先落库拿自增 id，再用正式编号回填，避免 max(id)+1 的并发重号窗口。
        AiKeeperSession session = new AiKeeperSession(noGenerator.temporary(), userId, mode,
                request.moodRecordId());
        sessionRepository.saveAndFlush(session);
        session.setSessionNo(noGenerator.format("ISL-K-", session.getId()));
        return toView(session);
    }

    @Transactional(readOnly = true)
    public KeeperSessionView session(Long userId, Long sessionId) {
        return toView(requireSession(userId, sessionId));
    }

    @Transactional
    public KeeperSendView send(Long userId, Long sessionId, KeeperMessageRequest request) {
        AiKeeperSession session = requireSession(userId, sessionId);
        if (!session.isActive()) {
            throw new ApiException(ErrorCode.CONFLICT, "会话已结束");
        }
        AiKeeperMessage existing = messageRepository
                .findBySessionIdAndClientUuid(sessionId, request.clientUuid())
                .orElse(null);
        if (existing != null) {
            return replay(session, existing);
        }
        String content = request.content().trim();
        SafetyMatch match = safetyRuleService.match(content);
        int riskLevel = match == null ? 0 : match.riskLevel();
        int seqNo = messageRepository.maxSeqNo(sessionId) + 1;

        if (match != null && match.requiresHotline()) {
            AiKeeperMessage userMessage = AiKeeperMessage.userMessage(sessionId, request.clientUuid(),
                    seqNo, content, riskLevel, true);
            messageRepository.save(userMessage);
            SafetyHotline hotline = safetyRuleService.defaultHotline().orElse(null);
            safetyEventService.record(match, content, userId, sessionId, userMessage.getId(),
                    SafetyEventSource.AI_INPUT, hotline == null ? null : hotline.getId());
            session.touch();
            return new KeeperSendView(userMessageView(userMessage), null, riskLevel, true,
                    KeeperHotlineView.from(hotline), false, session.getServiceMode());
        }

        AiKeeperMessage userMessage = AiKeeperMessage.userMessage(sessionId, request.clientUuid(),
                seqNo, content, riskLevel, false);
        messageRepository.save(userMessage);

        // 人工接待：第一句时给一个接入确认；有管理员接入（service_mode=2）就不再重复。
        if (seqNo == 1) {
            messageRepository.save(AiKeeperMessage.systemMessage(sessionId, seqNo + 1, WAITING_ACK));
        }
        session.touch();
        return new KeeperSendView(userMessageView(userMessage), null, riskLevel, false, null,
                true, session.getServiceMode());
    }

    @Transactional(readOnly = true)
    public Items<KeeperHistoryItem> history(Long userId, Long sessionId, int afterSeq) {
        requireSession(userId, sessionId);
        List<KeeperHistoryItem> items = messageRepository
                .findBySessionIdAndSeqNoGreaterThanOrderBySeqNoAsc(sessionId, Math.max(afterSeq, 0))
                .stream()
                .map(message -> new KeeperHistoryItem(message.getSeqNo(),
                        message.getRole().code(), message.getContent(),
                        message.getFinishStatus().code(), message.riskLevelValue(),
                        message.isBlocked(), message.firstReferencePostId(),
                        Times.toOffset(message.getCreatedAt())))
                .toList();
        return Items.of(items);
    }

    private AiKeeperSession requireSession(Long userId, Long sessionId) {
        return sessionRepository.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "会话不存在"));
    }

    private KeeperSessionView toView(AiKeeperSession session) {
        return new KeeperSessionView(session.getId(), session.getSessionNo(), session.getMode().code(),
                session.getServiceMode() == null ? AiKeeperSession.SERVICE_MODE_HUMAN
                        : session.getServiceMode());
    }

    private KeeperSendView replay(AiKeeperSession session, AiKeeperMessage userMessage) {
        Long sessionId = session.getId();
        AiKeeperMessage next = messageRepository
                .findFirstBySessionIdAndSeqNo(sessionId, userMessage.getSeqNo() + 1)
                .orElse(null);
        AiKeeperMessage reply = next != null && next.getRole() == KeeperMessageRole.KEEPER
                ? next : null;
        KeeperHotlineView hotline = userMessage.isBlocked()
                ? KeeperHotlineView.from(safetyRuleService.defaultHotline().orElse(null))
                : null;
        boolean waiting = reply == null && !userMessage.isBlocked()
                && session.getServiceMode() != AiKeeperSession.SERVICE_MODE_AI;
        return new KeeperSendView(userMessageView(userMessage),
                reply == null ? null : replyView(reply),
                userMessage.riskLevelValue(), userMessage.isBlocked(), hotline,
                waiting, session.getServiceMode());
    }

    private KeeperUserMessageView userMessageView(AiKeeperMessage message) {
        return new KeeperUserMessageView(message.getSeqNo(), message.getRole().code(),
                message.getContent(), Times.toOffset(message.getCreatedAt()));
    }

    private KeeperReplyView replyView(AiKeeperMessage message) {
        return new KeeperReplyView(message.getSeqNo(), message.getRole().code(),
                message.getContent(), message.getFinishStatus().code(),
                message.firstReferencePostId());
    }

    private KeeperMode parseMode(String mode) {
        try {
            return KeeperMode.fromCode(mode);
        } catch (RuntimeException e) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "mode 取 hug_only / sort_out / read_story");
        }
    }
}
