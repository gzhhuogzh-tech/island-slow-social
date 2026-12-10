package com.island.self.dto;

import java.time.OffsetDateTime;

public record CareRecordFinishRequest(OffsetDateTime endedAt, Boolean isCompleted) {
}
