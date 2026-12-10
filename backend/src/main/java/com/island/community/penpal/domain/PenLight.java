package com.island.community.penpal.domain;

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
 * 递灯邀请：(from_user_id, to_user_id) 唯一，一对方向只保留一盏灯。
 */
@Getter
@Setter
@Entity
@Table(name = "app_pen_light")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PenLight {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Setter(AccessLevel.NONE)
    @Column(name = "from_user_id", nullable = false, updatable = false)
    private Long fromUserId;

    @Setter(AccessLevel.NONE)
    @Column(name = "to_user_id", nullable = false, updatable = false)
    private Long toUserId;

    @Convert(converter = PenLightStatus.PersistenceConverter.class)
    @Column(name = "status", nullable = false)
    private PenLightStatus status = PenLightStatus.PENDING;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "responded_at")
    private LocalDateTime respondedAt;

    public PenLight(Long fromUserId, Long toUserId) {
        this.fromUserId = fromUserId;
        this.toUserId = toUserId;
    }
}
