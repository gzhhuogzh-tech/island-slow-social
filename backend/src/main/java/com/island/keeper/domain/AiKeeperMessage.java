package com.island.keeper.domain;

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
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Entity
@Table(name = "ai_keeper_message")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AiKeeperMessage {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Setter(AccessLevel.NONE)
    @Column(name = "session_id", nullable = false, updatable = false)
    private Long sessionId;

    @Setter(AccessLevel.NONE)
    @Column(name = "client_uuid", updatable = false, length = 64)
    private String clientUuid;

    @Setter(AccessLevel.NONE)
    @Column(name = "seq_no", nullable = false, updatable = false)
    private Integer seqNo;

    @Setter(AccessLevel.NONE)
    @Convert(converter = KeeperMessageRole.PersistenceConverter.class)
    @Column(name = "role", nullable = false, updatable = false)
    private KeeperMessageRole role;

    /** 人工守岛人回复对应的管理员 ID；AI 与用户消息为空。 */
    @Setter(AccessLevel.NONE)
    @Column(name = "admin_id")
    private Long adminId;

    @Setter(AccessLevel.NONE)
    @Column(name = "content", columnDefinition = "mediumtext")
    private String content;

    @Setter(AccessLevel.NONE)
    @Column(name = "model_code", length = 64)
    private String modelCode;

    @Setter(AccessLevel.NONE)
    @Column(name = "prompt_template_id")
    private Long promptTemplateId;

    @Setter(AccessLevel.NONE)
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "reference_post_ids", columnDefinition = "json")
    private List<Long> referencePostIds;

    @Setter(AccessLevel.NONE)
    @Column(name = "risk_level", nullable = false)
    private Byte riskLevel = 0;

    @Setter(AccessLevel.NONE)
    @Convert(converter = BooleanTinyintConverter.class)
    @Column(name = "is_blocked", nullable = false)
    private Boolean blocked = Boolean.FALSE;

    @Setter(AccessLevel.NONE)
    @Convert(converter = KeeperFinishStatus.PersistenceConverter.class)
    @Column(name = "finish_status", nullable = false)
    private KeeperFinishStatus finishStatus = KeeperFinishStatus.NORMAL;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false, columnDefinition = "datetime(3)")
    private LocalDateTime createdAt;

    public static AiKeeperMessage userMessage(Long sessionId, String clientUuid, int seqNo,
                                              String content, int riskLevel, boolean blocked) {
        AiKeeperMessage message = new AiKeeperMessage();
        message.sessionId = sessionId;
        message.clientUuid = clientUuid;
        message.seqNo = seqNo;
        message.role = KeeperMessageRole.USER;
        message.content = content;
        message.riskLevel = (byte) riskLevel;
        message.blocked = blocked;
        message.finishStatus = blocked ? KeeperFinishStatus.BLOCKED : KeeperFinishStatus.NORMAL;
        return message;
    }

    public static AiKeeperMessage keeperReply(Long sessionId, int seqNo, String content,
                                              String modelCode, Long referencePostId) {
        AiKeeperMessage message = new AiKeeperMessage();
        message.sessionId = sessionId;
        message.seqNo = seqNo;
        message.role = KeeperMessageRole.KEEPER;
        message.content = content;
        message.modelCode = modelCode;
        message.referencePostIds = referencePostId == null ? null : List.of(referencePostId);
        message.finishStatus = KeeperFinishStatus.NORMAL;
        return message;
    }

    /** 管理员人工回复：role 仍是「守岛人」，admin_id 记下是谁。 */
    public static AiKeeperMessage humanReply(Long sessionId, int seqNo, String content, Long adminId) {
        AiKeeperMessage message = new AiKeeperMessage();
        message.sessionId = sessionId;
        message.seqNo = seqNo;
        message.role = KeeperMessageRole.KEEPER;
        message.content = content;
        message.adminId = adminId;
        message.finishStatus = KeeperFinishStatus.NORMAL;
        return message;
    }

    /** 系统消息：比如“我在，先坐一会儿”的接入确认。 */
    public static AiKeeperMessage systemMessage(Long sessionId, int seqNo, String content) {
        AiKeeperMessage message = new AiKeeperMessage();
        message.sessionId = sessionId;
        message.seqNo = seqNo;
        message.role = KeeperMessageRole.SYSTEM;
        message.content = content;
        message.finishStatus = KeeperFinishStatus.NORMAL;
        return message;
    }

    public boolean isBlocked() {
        return Boolean.TRUE.equals(blocked);
    }

    public int riskLevelValue() {
        return riskLevel == null ? 0 : Byte.toUnsignedInt(riskLevel);
    }

    public Long firstReferencePostId() {
        return referencePostIds == null || referencePostIds.isEmpty() ? null : referencePostIds.get(0);
    }
}
