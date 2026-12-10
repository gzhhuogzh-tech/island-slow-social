package com.island.community.tag.domain;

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

@Getter
@Setter
@Entity
@Table(name = "community_tag")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CommunityTag {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Setter(AccessLevel.NONE)
    @Column(name = "tag_code", nullable = false, updatable = false, length = 32)
    private String tagCode;

    @Column(name = "tag_name", nullable = false, length = 32)
    private String tagName;

    @Convert(converter = TagGroup.PersistenceConverter.class)
    @Column(name = "tag_group", nullable = false)
    private TagGroup tagGroup;

    @Column(name = "sort_no", nullable = false)
    private Integer sortNo = 0;

    @Convert(converter = BooleanTinyintConverter.class)
    @Column(name = "status", nullable = false)
    private Boolean active = Boolean.TRUE;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public CommunityTag(String tagCode, String tagName, TagGroup tagGroup) {
        this.tagCode = tagCode;
        this.tagName = tagName;
        this.tagGroup = tagGroup;
    }

    public boolean isActive() {
        return Boolean.TRUE.equals(active);
    }
}
