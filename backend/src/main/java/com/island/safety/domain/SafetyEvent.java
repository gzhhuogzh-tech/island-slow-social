package com.island.safety.domain;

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
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.Map;

@Getter
@Entity
@Table(name = "safety_event")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SafetyEvent {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Column(name = "event_no", nullable = false, length = 40)
    private String eventNo;

    @Setter(AccessLevel.NONE)
    @Column(name = "user_id", updatable = false)
    private Long userId;

    @Setter(AccessLevel.NONE)
    @Column(name = "session_id", updatable = false)
    private Long sessionId;

    @Setter(AccessLevel.NONE)
    @Column(name = "message_id", updatable = false)
    private Long messageId;

    @Setter(AccessLevel.NONE)
    @Column(name = "post_id", updatable = false)
    private Long postId;

    @Setter(AccessLevel.NONE)
    @Column(name = "private_message_id", updatable = false)
    private Long privateMessageId;

    @Setter(AccessLevel.NONE)
    @Convert(converter = SafetyEventSource.PersistenceConverter.class)
    @Column(name = "source_type", nullable = false, updatable = false)
    private SafetyEventSource sourceType;

    /** SHA-256 摘要，不保存触发原文。 */
    @Setter(AccessLevel.NONE)
    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "input_digest", updatable = false, length = 64)
    private String inputDigest;

    @Setter(AccessLevel.NONE)
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "matched_keyword_snapshot", columnDefinition = "json")
    private Map<String, Object> matchedKeywordSnapshot;

    @Setter(AccessLevel.NONE)
    @Column(name = "risk_level", nullable = false, updatable = false)
    private Byte riskLevel;

    @Setter(AccessLevel.NONE)
    @Column(name = "action_code", nullable = false, updatable = false)
    private Byte actionCode;

    @Setter(AccessLevel.NONE)
    @Column(name = "hotline_id", updatable = false)
    private Long hotlineId;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false, columnDefinition = "datetime(3)")
    private LocalDateTime createdAt;

    public SafetyEvent(String eventNo, Long userId, Long sessionId, Long messageId,
                       SafetyEventSource sourceType, String inputDigest,
                       Map<String, Object> matchedKeywordSnapshot, int riskLevel,
                       int actionCode, Long hotlineId) {
        this.eventNo = eventNo;
        this.userId = userId;
        this.sessionId = sessionId;
        this.messageId = messageId;
        this.sourceType = sourceType;
        this.inputDigest = inputDigest;
        this.matchedKeywordSnapshot = matchedKeywordSnapshot;
        this.riskLevel = (byte) riskLevel;
        this.actionCode = (byte) actionCode;
        this.hotlineId = hotlineId;
    }

    /** 自增主键拿到后回填正式业务编号。 */
    public void setEventNo(String eventNo) {
        this.eventNo = eventNo;
    }
}
