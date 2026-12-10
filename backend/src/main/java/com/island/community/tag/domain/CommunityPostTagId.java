package com.island.community.tag.domain;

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
public class CommunityPostTagId implements Serializable {

    @Column(name = "post_id", nullable = false, updatable = false)
    private Long postId;

    @Column(name = "tag_id", nullable = false, updatable = false)
    private Long tagId;
}
