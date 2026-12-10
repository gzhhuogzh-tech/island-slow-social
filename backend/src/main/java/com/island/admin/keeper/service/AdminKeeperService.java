package com.island.admin.keeper.service;

import com.island.admin.service.AdminAuthService;
import com.island.admin.keeper.dto.AdminKeeperViews.*;
import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.support.Times;
import com.island.community.notification.domain.NotificationType;
import com.island.community.notification.service.NotificationCommand;
import com.island.community.notification.service.NotificationWriter;
import com.island.community.post.repository.CommunityPostRepository;
import com.island.keeper.domain.AiKeeperMessage;
import com.island.keeper.domain.AiKeeperSession;
import com.island.keeper.domain.KeeperMessageRole;
import com.island.keeper.domain.KeeperSessionStatus;
import com.island.keeper.repository.AiKeeperMessageRepository;
import com.island.keeper.repository.AiKeeperSessionRepository;
import com.island.self.glimmer.repository.SelfGlimmerNoteRepository;
import com.island.self.mood.repository.SelfMoodRecordRepository;
import com.island.user.domain.AppUser;
import com.island.user.repository.AppUserRepository;
import com.island.user.repository.UserCredentialRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 守岛人接线台：列出待接入/进行中的会话，看用户最近状态，以真人身份回复；回复会给用户写一条回声通知。
 */
@Service
@RequiredArgsConstructor
public class AdminKeeperService {

    private final AdminAuthService adminAuthService;
    private final AiKeeperSessionRepository sessionRepository;
    private final AiKeeperMessageRepository messageRepository;
    private final AppUserRepository userRepository;
    private final UserCredentialRepository credentialRepository;
    private final SelfMoodRecordRepository moodRepository;
    private final SelfGlimmerNoteRepository glimmerRepository;
    private final CommunityPostRepository postRepository;
    private final NotificationWriter notificationWriter;

    @Transactional(readOnly = true)
    public List<AdminKeeperSessionItem> list(Long adminId, String scope, int limit) {
        adminAuthService.requireActive(adminId);
        int size = Math.max(1, Math.min(limit, 100));
        PageRequest page = PageRequest.of(0, size);
        List<AiKeeperSession> sessions = "all".equalsIgnoreCase(scope)
                ? sessionRepository.findRecent(page)
                : sessionRepository.findOpen(KeeperSessionStatus.ACTIVE, page);
        Map<Long, AppUser> users = userRepository
                .findAllById(sessions.stream().map(AiKeeperSession::getUserId).distinct().toList())
                .stream().collect(Collectors.toMap(AppUser::getId, Function.identity()));
        return sessions.stream().map(session -> toItem(session, users.get(session.getUserId()))).toList();
    }

    @Transactional(readOnly = true)
    public AdminKeeperSessionDetail detail(Long adminId, Long sessionId) {
        adminAuthService.requireActive(adminId);
        AiKeeperSession session = requireSession(sessionId);
        AppUser user = userRepository.findById(session.getUserId())
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "用户不存在"));
        List<AdminKeeperMessageView> messages = messageRepository
                .findBySessionIdOrderBySeqNoAsc(sessionId).stream()
                .map(this::toMessage)
                .toList();
        return new AdminKeeperSessionDetail(toItem(session, user), toUserView(user), messages);
    }

    @Transactional
    public AdminKeeperReplyView reply(Long adminId, Long sessionId, String content) {
        adminAuthService.requireActive(adminId);
        String text = content == null ? "" : content.trim();
        if (text.isEmpty()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "回复不能为空");
        }
        if (text.length() > 4000) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "回复最多 4000 个字符");
        }
        AiKeeperSession session = requireSession(sessionId);
        if (!session.isActive()) {
            throw new ApiException(ErrorCode.CONFLICT, "会话已结束");
        }
        int seqNo = messageRepository.maxSeqNo(sessionId) + 1;
        AiKeeperMessage message = AiKeeperMessage.humanReply(sessionId, seqNo, text, adminId);
        messageRepository.save(message);
        session.markHuman(adminId);
        session.touch();
        sessionRepository.save(session);
        notificationWriter.write(new NotificationCommand(session.getUserId(),
                NotificationType.KEEPER_REPLY, null, null, "守岛人回了你一句"));
        AppUser user = userRepository.findById(session.getUserId()).orElse(null);
        return new AdminKeeperReplyView(toMessage(message), toItem(session, user));
    }

    @Transactional
    public AdminKeeperSessionItem close(Long adminId, Long sessionId) {
        adminAuthService.requireActive(adminId);
        AiKeeperSession session = requireSession(sessionId);
        session.close();
        session.touch();
        sessionRepository.save(session);
        AppUser user = userRepository.findById(session.getUserId()).orElse(null);
        return toItem(session, user);
    }

    private AiKeeperSession requireSession(Long sessionId) {
        return sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "会话不存在"));
    }

    private AdminKeeperSessionItem toItem(AiKeeperSession session, AppUser user) {
        AiKeeperMessage last = messageRepository
                .findFirstBySessionIdOrderBySeqNoDesc(session.getId()).orElse(null);
        int lastKeeperSeq = messageRepository.maxSeqNoByRole(session.getId(), KeeperMessageRole.KEEPER);
        int unread = messageRepository.countBySessionIdAndRoleAndSeqNoGreaterThan(
                session.getId(), KeeperMessageRole.USER, lastKeeperSeq);
        String moodCode = session.getMoodRecordId() == null ? null
                : moodRepository.findByIdAndUserIdAndDeletedAtIsNull(
                        session.getMoodRecordId(), session.getUserId())
                        .map(record -> record.getMoodCode().code())
                        .orElse(null);
        return new AdminKeeperSessionItem(session.getId(), session.getSessionNo(),
                session.getUserId(), user == null ? null : user.getUserNo(),
                user == null ? "未知岛民" : user.getNickname(),
                user == null ? null : user.getAvatarUrl(),
                session.getMode() == null ? null : session.getMode().code(),
                session.getServiceMode() == null ? AiKeeperSession.SERVICE_MODE_WAITING : session.getServiceMode(),
                session.getStatus().code(), moodCode,
                Times.toOffset(session.getStartedAt()),
                session.getLastActiveAt() == null ? null : Times.toOffset(session.getLastActiveAt()),
                last == null ? null : last.getContent(),
                last == null ? null : Times.toOffset(last.getCreatedAt()),
                unread);
    }

    private AdminKeeperUserView toUserView(AppUser user) {
        var moods = moodRepository
                .findByUserIdAndDeletedAtIsNullOrderByOccurredAtDescIdDesc(user.getId(),
                        PageRequest.of(0, 7))
                .getContent().stream()
                .map(record -> new AdminKeeperMoodView(record.getMoodCode().code(),
                        record.getIntensity() == null ? null : Byte.toUnsignedInt(record.getIntensity()),
                        record.getNote(), Times.toOffset(record.getOccurredAt())))
                .toList();
        var glimmers = glimmerRepository
                .findByUserIdAndDeletedAtIsNullOrderByIdDesc(user.getId(), PageRequest.of(0, 5))
                .getContent().stream()
                .map(note -> new AdminKeeperGlimmerView(note.getContent(), note.getCapsuleCode(),
                        note.getNoteDate()))
                .toList();
        String todayMood = moods.stream()
                .filter(mood -> mood.occurredAt() != null
                        && mood.occurredAt().toLocalDate().equals(Times.now().toLocalDate()))
                .map(AdminKeeperMoodView::moodCode)
                .findFirst().orElse(null);
        return new AdminKeeperUserView(user.getUserNo(), user.getNickname(), user.getBio(),
                user.getAvatarUrl(), credentialRepository.existsByUserId(user.getId()),
                Times.toOffset(user.getCreatedAt()),
                postRepository.countByAuthorIdAndDeletedAtIsNull(user.getId()),
                glimmerRepository.countByUserIdAndDeletedAtIsNull(user.getId()),
                moodRepository.countByUserIdAndDeletedAtIsNull(user.getId()),
                todayMood, moods, glimmers);
    }

    private AdminKeeperMessageView toMessage(AiKeeperMessage message) {
        return new AdminKeeperMessageView(message.getId(), message.getSeqNo(),
                message.getRole().code(), message.getAdminId(), message.getContent(),
                message.riskLevelValue(), message.isBlocked(),
                Times.toOffset(message.getCreatedAt()));
    }
}

