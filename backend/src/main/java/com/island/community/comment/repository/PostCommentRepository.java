package com.island.community.comment.repository;

import com.island.community.comment.domain.CommentStatus;
import com.island.community.comment.domain.PostComment;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PostCommentRepository extends JpaRepository<PostComment, Long> {

    Optional<PostComment> findByUserIdAndClientUuid(Long userId, String clientUuid);

    Optional<PostComment> findByIdAndPostId(Long id, Long postId);

    @Query("""
            select c
              from PostComment c
             where c.postId = :postId
               and c.status = :status
               and (:cursorId is null or c.id > :cursorId)
             order by c.id asc
            """)
    Slice<PostComment> findPage(@Param("postId") Long postId,
                                @Param("status") CommentStatus status,
                                @Param("cursorId") Long cursorId,
                                Pageable pageable);
}
