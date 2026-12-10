package com.island.community.tag.domain;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Entity
@Table(name = "community_post_tag")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CommunityPostTag {

    @EmbeddedId
    private CommunityPostTagId id;

    public CommunityPostTag(Long postId, Long tagId) {
        this.id = new CommunityPostTagId(postId, tagId);
    }
}
