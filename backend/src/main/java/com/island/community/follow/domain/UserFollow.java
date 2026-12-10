package com.island.community.follow.domain;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * 单向关注；正反两条记录同时存在即为互相关注。
 */
@Getter
@Entity
@Table(name = "user_follow")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserFollow {

    @EmbeddedId
    private UserFollowId id;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public UserFollow(Long followerId, Long followedId) {
        if (followerId == null || followedId == null) {
            throw new IllegalArgumentException("Both user ids are required");
        }
        if (followerId.equals(followedId)) {
            throw new IllegalArgumentException("A user cannot follow themselves");
        }
        this.id = new UserFollowId(followerId, followedId);
    }

    public Long followerId() {
        return id.getFollowerId();
    }

    public Long followedId() {
        return id.getFollowedId();
    }
}
