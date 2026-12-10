package com.island.community.post.domain;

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
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Getter
@Setter
@Entity
@Table(name = "community_post")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CommunityPost {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Column(name = "post_no", nullable = false, length = 32)
    private String postNo;

    @Column(name = "author_id")
    private Long authorId;

    @Column(name = "client_uuid", updatable = false, length = 64)
    private String clientUuid;

    @Convert(converter = PostType.PersistenceConverter.class)
    @Column(name = "post_type", nullable = false, updatable = false)
    private PostType postType;

    @Convert(converter = PostSourceType.PersistenceConverter.class)
    @Column(name = "source_type", nullable = false, updatable = false)
    private PostSourceType sourceType = PostSourceType.USER;

    @Column(name = "title", length = 128)
    private String title;

    @Column(name = "content", columnDefinition = "text")
    private String content;

    @Column(name = "stage_reef", columnDefinition = "mediumtext")
    private String stageReef;

    @Column(name = "stage_anchor", columnDefinition = "mediumtext")
    private String stageAnchor;

    @Column(name = "stage_coast", columnDefinition = "mediumtext")
    private String stageCoast;

    @Column(name = "quote", length = 45)
    private String quote;

    @Column(name = "author_alias", length = 50)
    private String authorAlias;

    @Convert(converter = BooleanTinyintConverter.class)
    @Column(name = "is_anonymous", nullable = false)
    private Boolean anonymous = Boolean.TRUE;

    @Convert(converter = PostStatus.PersistenceConverter.class)
    @Column(name = "status", nullable = false)
    private PostStatus status = PostStatus.DRAFT;

    @Column(name = "reviewed_by")
    private Long reviewedBy;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Column(name = "review_note", length = 500)
    private String reviewNote;

    @Column(name = "published_at")
    private LocalDateTime publishedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    public CommunityPost(String postNo, Long authorId, PostType postType,
                         PostSourceType sourceType) {
        this.postNo = postNo;
        this.authorId = authorId;
        this.postType = postType;
        this.sourceType = sourceType;
    }

    public boolean isDeleted() {
        return deletedAt != null;
    }
}
