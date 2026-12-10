package com.island.community.relation.domain;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "user_block")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserBlock {

    @EmbeddedId
    private UserBlockId id;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public UserBlock(Long blockerId, Long blockedId) {
        if (blockerId == null || blockedId == null) {
            throw new IllegalArgumentException("Both user ids are required");
        }
        if (blockerId.equals(blockedId)) {
            throw new IllegalArgumentException("A user cannot block themselves");
        }
        this.id = new UserBlockId(blockerId, blockedId);
    }
}
