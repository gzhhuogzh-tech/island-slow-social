package com.island.self.glimmer.domain;

import com.island.self.mood.domain.MoodCode;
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
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "self_glimmer_note")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SelfGlimmerNote {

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
    @Column(name = "capsule_code", updatable = false, length = 32)
    private String capsuleCode;

    @Setter(AccessLevel.NONE)
    @Column(name = "content", updatable = false, columnDefinition = "text")
    private String content;

    @Setter(AccessLevel.NONE)
    @Convert(converter = MoodCode.PersistenceConverter.class)
    @Column(name = "mood_code", updatable = false, length = 20)
    private MoodCode moodCode;

    @Setter(AccessLevel.NONE)
    @Column(name = "source_code", nullable = false, length = 20)
    private String sourceCode = "manual";

    @Setter(AccessLevel.NONE)
    @Column(name = "note_date", nullable = false, updatable = false)
    private LocalDate noteDate;

    @Setter(AccessLevel.NONE)
    @Column(name = "occurred_at", nullable = false, updatable = false, columnDefinition = "datetime(3)")
    private LocalDateTime occurredAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Setter
    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    public SelfGlimmerNote(Long userId, String clientUuid, String capsuleCode, String content,
                           MoodCode moodCode, LocalDate noteDate, LocalDateTime occurredAt) {
        this.userId = userId;
        this.clientUuid = clientUuid;
        this.capsuleCode = capsuleCode;
        this.content = content;
        this.moodCode = moodCode;
        this.noteDate = noteDate;
        this.occurredAt = occurredAt;
    }

    public boolean isDeleted() {
        return deletedAt != null;
    }
}
