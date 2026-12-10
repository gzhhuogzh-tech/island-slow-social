package com.island.community.penpal.domain;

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
 * 笔友慢信。deliver_at 为 NULL 视为即时（本功能必填），未送达前正文不下发。
 */
@Getter
@Setter
@Entity
@Table(name = "private_message")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PrivateMessage {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Setter(AccessLevel.NONE)
    @Column(name = "conversation_id", nullable = false, updatable = false)
    private Long conversationId;

    @Setter(AccessLevel.NONE)
    @Column(name = "sender_id", nullable = false, updatable = false)
    private Long senderId;

    @Setter(AccessLevel.NONE)
    @Column(name = "client_uuid", updatable = false, length = 64)
    private String clientUuid;

    @Column(name = "seq_no", nullable = false)
    private Integer seqNo;

    @Column(name = "content", nullable = false, columnDefinition = "mediumtext")
    private String content;

    @Column(name = "deliver_at", columnDefinition = "datetime(3)")
    private LocalDateTime deliverAt;

    @Column(name = "read_light_at", columnDefinition = "datetime(3)")
    private LocalDateTime readLightAt;

    @Convert(converter = BooleanTinyintConverter.class)
    @Column(name = "notified", nullable = false)
    private Boolean notified = Boolean.FALSE;

    @Convert(converter = PrivateMessageStatus.PersistenceConverter.class)
    @Column(name = "status", nullable = false)
    private PrivateMessageStatus status = PrivateMessageStatus.NORMAL;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false,
            columnDefinition = "datetime(3)")
    private LocalDateTime createdAt;

    public PrivateMessage(Long conversationId, Long senderId, String clientUuid, int seqNo,
                          String content, LocalDateTime deliverAt) {
        this.conversationId = conversationId;
        this.senderId = senderId;
        this.clientUuid = clientUuid;
        this.seqNo = seqNo;
        this.content = content;
        this.deliverAt = deliverAt;
    }

    public boolean isDelivered(LocalDateTime now) {
        return deliverAt != null && !deliverAt.isAfter(now);
    }
}
