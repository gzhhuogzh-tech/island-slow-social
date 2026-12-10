package com.island.community.follow.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.io.Serializable;

@Getter
@Setter
@Embeddable
@EqualsAndHashCode
@NoArgsConstructor
@AllArgsConstructor
public class UserFollowId implements Serializable {

    @Column(name = "follower_id", nullable = false, updatable = false)
    private Long followerId;

    @Column(name = "followed_id", nullable = false, updatable = false)
    private Long followedId;
}
