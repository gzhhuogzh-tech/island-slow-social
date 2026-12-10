package com.island.self.letter.domain;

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

import java.time.LocalDateTime;

/**
 * 灯塔来信：写信人=收信人，未到 deliver_at 前内容不下发。
 */
@Getter
@Setter
@Entity
@Table(name = "app_letter")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AppLetter {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Setter(AccessLevel.NONE)
    @Column(name = "user_id", nullable = false, updatable = false)
    private Long userId;

    @Column(name = "content", nullable = false, length = 2000)
    private String content;

    @Column(name = "deliver_at", nullable = false)
    private LocalDateTime deliverAt;

    @Convert(converter = BooleanTinyintConverter.class)
    @Column(name = "read_flag", nullable = false)
    private Boolean readFlag = Boolean.FALSE;

    @Convert(converter = BooleanTinyintConverter.class)
    @Column(name = "notified", nullable = false)
    private Boolean notified = Boolean.FALSE;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public AppLetter(Long userId, String content, LocalDateTime deliverAt) {
        this.userId = userId;
        this.content = content;
        this.deliverAt = deliverAt;
    }
}
