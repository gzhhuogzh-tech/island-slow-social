package com.island.self.care.domain;

import com.island.common.persistence.BooleanTinyintConverter;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Duration;
import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "self_care_record")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SelfCareRecord {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Setter(AccessLevel.NONE)
    @Column(name = "user_id", nullable = false, updatable = false)
    private Long userId;

    @Setter(AccessLevel.NONE)
    @Column(name = "activity_id", nullable = false, updatable = false)
    private Long activityId;

    @Setter(AccessLevel.NONE)
    @Column(name = "client_uuid", nullable = false, updatable = false, length = 64)
    private String clientUuid;

    @Setter(AccessLevel.NONE)
    @Column(name = "started_at", nullable = false, updatable = false, columnDefinition = "datetime(3)")
    private LocalDateTime startedAt;

    @Column(name = "ended_at", columnDefinition = "datetime(3)")
    private LocalDateTime endedAt;

    @Column(name = "duration_sec", nullable = false)
    private Integer durationSec = 0;

    @Convert(converter = BooleanTinyintConverter.class)
    @Column(name = "is_completed", nullable = false)
    private Boolean completed = Boolean.FALSE;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public SelfCareRecord(Long userId, Long activityId, String clientUuid, LocalDateTime startedAt) {
        this.userId = userId;
        this.activityId = activityId;
        this.clientUuid = clientUuid;
        this.startedAt = startedAt;
    }

    /** 结束活动并记录时长；重复调用以最后一次为准。 */
    public void finish(LocalDateTime endedAt, boolean completed) {
        this.endedAt = endedAt;
        this.completed = completed;
        long seconds = Duration.between(startedAt, endedAt).getSeconds();
        this.durationSec = (int) Math.max(0, Math.min(seconds, Integer.MAX_VALUE));
    }

    public boolean isCompleted() {
        return Boolean.TRUE.equals(completed);
    }
}
