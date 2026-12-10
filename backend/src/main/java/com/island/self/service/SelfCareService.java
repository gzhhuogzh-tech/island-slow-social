package com.island.self.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.support.Times;
import com.island.self.care.domain.SelfCareActivity;
import com.island.self.care.domain.SelfCareRecord;
import com.island.self.care.repository.SelfCareActivityRepository;
import com.island.self.care.repository.SelfCareRecordRepository;
import com.island.self.dto.ActivityView;
import com.island.self.dto.CareRecordFinishRequest;
import com.island.self.dto.CareRecordStartRequest;
import com.island.self.dto.CareRecordView;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SelfCareService {

    private final SelfCareActivityRepository activityRepository;
    private final SelfCareRecordRepository recordRepository;

    @Transactional(readOnly = true)
    public List<ActivityView> activities() {
        return activityRepository.findAllByActiveTrueOrderByActivityTypeAscSortNoAsc().stream()
                .map(ActivityView::from)
                .toList();
    }

    @Transactional
    public CareRecordView start(Long userId, CareRecordStartRequest request) {
        java.util.Optional<SelfCareRecord> existing =
                recordRepository.findByUserIdAndClientUuid(userId, request.clientUuid());
        if (existing.isPresent()) {
            return CareRecordView.from(existing.get());
        }
        SelfCareActivity activity = activityRepository.findByIdAndActiveTrue(request.activityId())
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "活动不存在"));
        LocalDateTime startedAt = request.startedAt() == null
                ? Times.now() : Times.toLocal(request.startedAt());
        SelfCareRecord record = new SelfCareRecord(userId, activity.getId(),
                request.clientUuid(), startedAt);
        return CareRecordView.from(recordRepository.save(record));
    }

    @Transactional
    public CareRecordView finish(Long userId, Long id, CareRecordFinishRequest request) {
        if (request.endedAt() == null) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "endedAt 不能为空");
        }
        SelfCareRecord record = recordRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "记录不存在"));
        LocalDateTime endedAt = Times.toLocal(request.endedAt());
        if (endedAt.isBefore(record.getStartedAt())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "endedAt 不能早于开始时间");
        }
        boolean completed = request.isCompleted() == null || request.isCompleted();
        record.finish(endedAt, completed);
        return CareRecordView.from(record);
    }
}
