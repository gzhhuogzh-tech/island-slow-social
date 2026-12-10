package com.island.community.comment.domain;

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
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * 故事留言：平铺、不做楼层，删除用 status 软隐藏。
 */
@Getter
@Entity
@Table(name = "app_post_comment")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PostComment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Column(name = "post_id", nullable = false, updatable = false)
    private Long postId;

    /** 回复的留言 ID；主留言为空。只做一层平铺，不做多级楼层。 */
    @Column(name = "parent_id", updatable = false)
    private Long parentId;

    @Column(name = "user_id", nullable = false, updatable = false)
    private Long userId;

    @Column(name = "client_uuid", nullable = false, updatable = false, length = 64)
    private String clientUuid;

    @Column(name = "content", nullable = false, length = 500)
    private String content;

    @Convert(converter = CommentStatus.PersistenceConverter.class)
    @Column(name = "status", nullable = false)
    private CommentStatus status = CommentStatus.NORMAL;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public PostComment(Long postId, Long parentId, Long userId, String clientUuid, String content) {
        this.postId = postId;
        this.parentId = parentId;
        this.userId = userId;
        this.clientUuid = clientUuid;
        this.content = content;
    }

    public void hide() {
        this.status = CommentStatus.HIDDEN;
    }
}
