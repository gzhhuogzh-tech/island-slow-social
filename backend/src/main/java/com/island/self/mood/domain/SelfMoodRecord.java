package com.island.self.mood.domain;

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

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "self_mood_record")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SelfMoodRecord {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Setter(AccessLevel.NONE)
    @Column(name = "user_id", nullable = false, updatable = false)
    private Long userId;

    @Setter(AccessLevel.NONE)
    @Column(name = "client_uuid", nullable = false, updatable = false, length = 64)
    private String clientUuid;

    @Setter(AccessLevel.NONE)
    @Convert(converter = MoodCode.PersistenceConverter.class)
    @Column(name = "mood_code", nullable = false, updatable = false, length = 20)
    private MoodCode moodCode;

    @Setter(AccessLevel.NONE)
    @Column(name = "intensity", nullable = false)
    private Byte intensity;

    @Setter(AccessLevel.NONE)
    @Column(name = "note", length = 255)
    private String note;

    @Setter(AccessLevel.NONE)
    @Column(name = "source_code", nullable = false, length = 20)
    private String sourceCode = "manual";

    @Setter(AccessLevel.NONE)
    @Column(name = "recorded_date", nullable = false, updatable = false)
    private LocalDate recordedDate;

    @Setter(AccessLevel.NONE)
    @Column(name = "occurred_at", nullable = false, updatable = false, columnDefinition = "datetime(3)")
    private LocalDateTime occurredAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Setter
    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    public SelfMoodRecord(Long userId, String clientUuid, MoodCode moodCode, Byte intensity,
                          String note, LocalDate recordedDate, LocalDateTime occurredAt) {
        this.userId = userId;
        this.clientUuid = clientUuid;
        this.moodCode = moodCode;
        this.intensity = intensity;
        this.note = note;
        this.recordedDate = recordedDate;
        this.occurredAt = occurredAt;
    }

    public boolean isDeleted() {
        return deletedAt != null;
    }
}
