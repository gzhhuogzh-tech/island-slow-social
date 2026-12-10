package com.island.self.dto;

import com.island.self.care.domain.SelfCareRecord;

public record CareRecordView(Long id, Integer durationSec, boolean isCompleted) {

    public static CareRecordView from(SelfCareRecord record) {
        return new CareRecordView(record.getId(), record.getDurationSec(), record.isCompleted());
    }
}
