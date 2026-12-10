package com.island.community.interaction.domain;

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
@Table(name = "community_interaction")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CommunityInteraction {

    @EmbeddedId
    private CommunityInteractionId id;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public CommunityInteraction(Long postId, Long userId, InteractionType type) {
        this.id = new CommunityInteractionId(postId, userId, (byte) type.code());
    }

    public InteractionType getInteractionType() {
        return InteractionType.fromCode(Byte.toUnsignedInt(id.getInteractionType()));
    }
}
