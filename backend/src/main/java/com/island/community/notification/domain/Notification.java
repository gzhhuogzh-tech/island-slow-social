package com.island.community.notification.domain;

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

import java.time.LocalDateTime;

/**
 * 回声通知。写入走原生 INSERT IGNORE（唯一键去重 + 失败隔离），实体只用于查询与标记已读。
 */
@Getter
@Entity
@Table(name = "app_notification")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Convert(converter = NotificationType.PersistenceConverter.class)
    @Column(name = "type_code", nullable = false, length = 24)
    private NotificationType typeCode;

    @Column(name = "actor_id")
    private Long actorId;

    @Column(name = "post_id")
    private Long postId;

    @Column(name = "title_snapshot", length = 128)
    private String titleSnapshot;

    @Convert(converter = BooleanTinyintConverter.class)
    @Column(name = "is_read", nullable = false)
    private Boolean readFlag;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
