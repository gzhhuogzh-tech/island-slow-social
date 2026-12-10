package com.island.self.dto;

import com.island.self.mood.domain.SelfMoodRecord;

import java.time.LocalDate;
import java.time.OffsetDateTime;

public record MoodView(Long id, String moodCode, Integer intensity, String note,
                       LocalDate recordedDate, OffsetDateTime occurredAt) {

    public static MoodView from(SelfMoodRecord record) {
        return new MoodView(record.getId(),
                record.getMoodCode() == null ? null : record.getMoodCode().code(),
                record.getIntensity() == null ? null : Byte.toUnsignedInt(record.getIntensity()),
                record.getNote(), record.getRecordedDate(),
                com.island.common.support.Times.toOffset(record.getOccurredAt()));
    }
}
