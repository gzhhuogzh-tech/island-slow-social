package com.island.self.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.support.Times;
import com.island.self.dto.MoodCreateRequest;
import com.island.self.dto.MoodView;
import com.island.self.mood.domain.MoodCode;
import com.island.self.mood.domain.SelfMoodRecord;
import com.island.self.mood.repository.SelfMoodRecordRepository;
import com.island.user.domain.AppUser;
import com.island.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class MoodService {

    private final SelfMoodRecordRepository moodRepository;
    private final UserService userService;

    @Transactional
    public MoodView create(Long userId, MoodCreateRequest request) {
        Optional<SelfMoodRecord> existing =
                moodRepository.findByUserIdAndClientUuid(userId, request.clientUuid());
        if (existing.isPresent()) {
            return MoodView.from(existing.get());
        }
        AppUser user = userService.requireActiveUser(userId);
        ZoneId zone = zoneOf(user.getTimezone());
        LocalDateTime occurredAt = LocalDateTime.now(zone);
        LocalDate recordedDate = occurredAt.toLocalDate();
        MoodCode moodCode = parseMoodCode(request.moodCode());
        int intensity = request.intensity() == null ? 50 : request.intensity();
        SelfMoodRecord record = new SelfMoodRecord(userId, request.clientUuid(), moodCode,
                (byte) intensity, blankToNull(request.note()), recordedDate, occurredAt);
        return MoodView.from(moodRepository.save(record));
    }

    @Transactional(readOnly = true)
    public List<MoodView> listRecent(Long userId, int limit) {
        int size = Math.max(1, Math.min(limit, 100));
        return moodRepository
                .findByUserIdAndDeletedAtIsNullOrderByOccurredAtDescIdDesc(userId, PageRequest.of(0, size))
                .getContent().stream()
                .map(MoodView::from)
                .toList();
    }

    private MoodCode parseMoodCode(String code) {
        try {
            return MoodCode.fromCode(code);
        } catch (IllegalArgumentException e) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "moodCode 取值不合法");
        }
    }

    private ZoneId zoneOf(String timezone) {
        try {
            return timezone == null || timezone.isBlank() ? Times.ZONE : ZoneId.of(timezone);
        } catch (RuntimeException e) {
            return Times.ZONE;
        }
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }
}
