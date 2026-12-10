package com.island.keeper.domain;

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

import java.time.LocalDateTime;

@Getter
@Setter
@Entity
@Table(name = "ai_keeper_session")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AiKeeperSession {

    /** 接待方式：AI 代答 / 管理员人工 / 已提交、等管理员接入 */
    public static final int SERVICE_MODE_AI = 1;
    public static final int SERVICE_MODE_HUMAN = 2;
    public static final int SERVICE_MODE_WAITING = 3;

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Column(name = "session_no", nullable = false, length = 40)
    private String sessionNo;

    @Setter(AccessLevel.NONE)
    @Column(name = "user_id", nullable = false, updatable = false)
    private Long userId;

    @Setter(AccessLevel.NONE)
    @Convert(converter = KeeperMode.PersistenceConverter.class)
    @Column(name = "mode_code", nullable = false, updatable = false, length = 20)
    private KeeperMode mode;

    /** 1 AI 2 人工 3 待接入；新会话一律走 3（人工接待），管理后台接线后改 2 */
    @Column(name = "service_mode", nullable = false)
    private Integer serviceMode = SERVICE_MODE_WAITING;

    @Setter
    @Column(name = "assigned_admin_id")
    private Long assignedAdminId;

    @Setter(AccessLevel.NONE)
    @Column(name = "mood_record_id", updatable = false)
    private Long moodRecordId;

    @Setter
    @Column(name = "title", length = 128)
    private String title;

    @Convert(converter = KeeperSessionStatus.PersistenceConverter.class)
    @Column(name = "status", nullable = false)
    private KeeperSessionStatus status = KeeperSessionStatus.ACTIVE;

    @CreationTimestamp
    @Column(name = "started_at", nullable = false, updatable = false, columnDefinition = "datetime(3)")
    private LocalDateTime startedAt;

    @Column(name = "last_active_at", columnDefinition = "datetime(3)")
    private LocalDateTime lastActiveAt;

    @Column(name = "closed_at")
    private LocalDateTime closedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public AiKeeperSession(String sessionNo, Long userId, KeeperMode mode, Long moodRecordId) {
        this.sessionNo = sessionNo;
        this.userId = userId;
        this.mode = mode;
        this.moodRecordId = moodRecordId;
        this.serviceMode = SERVICE_MODE_WAITING;
    }

    public void touch() {
        this.lastActiveAt = com.island.common.support.Times.now();
    }

    /** 管理员接入：转人工接待并记下接线人。 */
    public void markHuman(Long adminId) {
        this.serviceMode = SERVICE_MODE_HUMAN;
        this.assignedAdminId = adminId;
    }

    public void close() {
        this.status = KeeperSessionStatus.CLOSED;
        this.closedAt = com.island.common.support.Times.now();
    }

    /** 自增主键拿到后回填正式业务编号。 */
    public void setSessionNo(String sessionNo) {
        this.sessionNo = sessionNo;
    }

    public boolean isActive() {
        return status == KeeperSessionStatus.ACTIVE;
    }
}
