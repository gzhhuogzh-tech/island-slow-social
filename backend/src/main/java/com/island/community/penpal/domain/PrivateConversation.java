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
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * 双人笔友会话；表有 CHECK(user_low_id < user_high_id)，一对用户只保留一条会话。
 */
@Getter
@Setter
@Entity
@Table(name = "private_conversation")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PrivateConversation {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Column(name = "conversation_no", nullable = false, length = 40)
    private String conversationNo;

    @Setter(AccessLevel.NONE)
    @Column(name = "user_low_id", nullable = false, updatable = false)
    private Long userLowId;

    @Setter(AccessLevel.NONE)
    @Column(name = "user_high_id", nullable = false, updatable = false)
    private Long userHighId;

    @Convert(converter = ConversationStatus.PersistenceConverter.class)
    @Column(name = "status", nullable = false)
    private ConversationStatus status = ConversationStatus.ACTIVE;

    @Column(name = "last_message_at", columnDefinition = "datetime(3)")
    private LocalDateTime lastMessageAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public PrivateConversation(String conversationNo, Long userLowId, Long userHighId) {
        if (userLowId >= userHighId) {
            throw new IllegalArgumentException("user_low_id must be smaller than user_high_id");
        }
        this.conversationNo = conversationNo;
        this.userLowId = userLowId;
        this.userHighId = userHighId;
    }

    public boolean involves(Long userId) {
        return userLowId.equals(userId) || userHighId.equals(userId);
    }

    public Long otherUserId(Long userId) {
        return userLowId.equals(userId) ? userHighId : userLowId;
    }
}
