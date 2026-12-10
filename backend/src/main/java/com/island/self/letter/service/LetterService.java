package com.island.self.letter.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.api.Items;
import com.island.common.support.Times;
import com.island.self.letter.domain.AppLetter;
import com.island.self.letter.dto.LetterCreateRequest;
import com.island.self.letter.dto.LetterOpenView;
import com.island.self.letter.dto.LetterView;
import com.island.self.letter.repository.AppLetterRepository;
import com.island.user.service.RegisteredUserGuard;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class LetterService {

    private static final Set<Integer> ALLOWED_DAYS = Set.of(7, 30, 100, 365);
    private static final int MAX_CONTENT_LENGTH = 2000;
    private static final String STATUS_LOCKED = "locked";
    private static final String STATUS_DUE = "due";
    private static final String STATUS_READ = "read";

    private final AppLetterRepository letterRepository;
    private final RegisteredUserGuard registeredUserGuard;

    @Transactional
    public LetterView create(Long userId, LetterCreateRequest request) {
        registeredUserGuard.requireRegistered(userId, "登录后才能给未来写信");
        Integer days = request.days();
        if (days == null || !ALLOWED_DAYS.contains(days)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "days 只允许 7 / 30 / 100 / 365");
        }
        String content = request.content() == null ? "" : request.content().trim();
        if (content.isEmpty()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "content 不能为空");
        }
        if (content.length() > MAX_CONTENT_LENGTH) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "content 最多 2000 个字符");
        }
        AppLetter letter = new AppLetter(userId, content, Times.now().plusDays(days));
        letterRepository.save(letter);
        return toView(letter);
    }

    @Transactional(readOnly = true)
    public Items<LetterView> list(Long userId) {
        registeredUserGuard.requireRegistered(userId, "登录后才能看灯塔来信");
        List<LetterView> items = letterRepository
                .findByUserIdOrderByDeliverAtAscIdAsc(userId).stream()
                .map(this::toView)
                .toList();
        return Items.of(items);
    }

    @Transactional
    public LetterOpenView open(Long userId, Long letterId) {
        registeredUserGuard.requireRegistered(userId, "登录后才能拆信");
        AppLetter letter = letterRepository.findById(letterId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "来信不存在"));
        if (!userId.equals(letter.getUserId())) {
            throw new ApiException(ErrorCode.FORBIDDEN, "只能拆自己的信");
        }
        LocalDateTime now = Times.now();
        if (now.isBefore(letter.getDeliverAt())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "还没到亮灯的时候");
        }
        if (!Boolean.TRUE.equals(letter.getReadFlag())) {
            letter.setReadFlag(Boolean.TRUE);
        }
        // 表里没有 read_at 列：首次拆信时间无法持久化，readAt 取本次拆信时刻（重复拆仍幂等返回内容）。
        OffsetDateTime readAt = Times.toOffset(now);
        return new LetterOpenView(letter.getId(), letter.getContent(),
                Times.toOffset(letter.getCreatedAt()), readAt);
    }

    private LetterView toView(AppLetter letter) {
        boolean read = Boolean.TRUE.equals(letter.getReadFlag());
        String status = read ? STATUS_READ
                : (letter.getDeliverAt().isAfter(Times.now()) ? STATUS_LOCKED : STATUS_DUE);
        // 未拆开的信（locked / due）一律不下发正文。
        String content = read ? letter.getContent() : null;
        long daysLeft = Math.max(0,
                ChronoUnit.DAYS.between(Times.today(), letter.getDeliverAt().toLocalDate()));
        return new LetterView(letter.getId(), daysLeft, Times.toOffset(letter.getDeliverAt()),
                status, content);
    }
}
