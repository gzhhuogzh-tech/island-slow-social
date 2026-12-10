package com.island.community.post.repository;

import com.island.community.post.domain.CommunityPost;
import com.island.community.post.domain.PostStatus;
import com.island.community.post.domain.PostType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CommunityPostRepository extends JpaRepository<CommunityPost, Long> {

    Optional<CommunityPost> findByPostNoAndDeletedAtIsNull(String postNo);

    boolean existsByPostNo(String postNo);

    Slice<CommunityPost> findByAuthorIdAndDeletedAtIsNullOrderByCreatedAtDesc(
            Long authorId, Pageable pageable);

    @Query("""
            select p
              from CommunityPost p
             where p.status = :status
               and p.publishedAt is not null
               and p.deletedAt is null
             order by p.publishedAt desc, p.id desc
            """)
    Slice<CommunityPost> findFirstFeedPage(@Param("status") PostStatus status,
                                           Pageable pageable);

    @Query("""
            select p
              from CommunityPost p
             where p.status = :status
               and p.publishedAt is not null
               and p.deletedAt is null
               and (p.publishedAt < :cursorTime
                    or (p.publishedAt = :cursorTime and p.id < :cursorId))
             order by p.publishedAt desc, p.id desc
            """)
    Slice<CommunityPost> findFeedPageAfter(@Param("status") PostStatus status,
                                           @Param("cursorTime") LocalDateTime cursorTime,
                                           @Param("cursorId") Long cursorId,
                                           Pageable pageable);

    @Query("""
            select p
              from CommunityPost p
             where p.status = :status
               and p.deletedAt is null
             order by p.createdAt asc, p.id asc
            """)
    Slice<CommunityPost> findReviewQueue(@Param("status") PostStatus status,
                                          Pageable pageable);

    long countByStatusAndDeletedAtIsNull(PostStatus status);

    long countByAuthorIdAndDeletedAtIsNull(Long authorId);

    Optional<CommunityPost> findByIdAndDeletedAtIsNull(Long id);

    Optional<CommunityPost> findByAuthorIdAndClientUuidAndDeletedAtIsNull(Long authorId, String clientUuid);

    @Query("select coalesce(max(p.id), 0) + 1 from CommunityPost p")
    long nextId();

    @Query("""
            select p
              from CommunityPost p
             where p.status = :status
               and p.publishedAt is not null
               and p.deletedAt is null
               and (:cursorId is null or p.id < :cursorId)
               and (p.authorId is null or p.authorId not in :excludedAuthorIds)
               and (:tagId is null or exists (
                     select pt
                       from CommunityPostTag pt
                      where pt.id.postId = p.id
                        and pt.id.tagId = :tagId))
             order by p.id desc
            """)
    Slice<CommunityPost> findPublishedFeed(@Param("status") PostStatus status,
                                           @Param("tagId") Long tagId,
                                           @Param("excludedAuthorIds") Collection<Long> excludedAuthorIds,
                                           @Param("cursorId") Long cursorId,
                                           Pageable pageable);

    @Query("""
            select p
              from CommunityPost p
             where p.status = :status
               and p.publishedAt is not null
               and p.deletedAt is null
               and (lower(p.title) like :pattern
                 or lower(p.stageReef) like :pattern
                 or lower(p.stageAnchor) like :pattern
                 or lower(p.stageCoast) like :pattern
                 or lower(p.content) like :pattern
                 or lower(p.quote) like :pattern)
               and (:cursorId is null or exists (
                     select 1
                       from CommunityPost c
                      where c.id = :cursorId
                        and (p.publishedAt < c.publishedAt
                             or (p.publishedAt = c.publishedAt and p.id < c.id))))
             order by p.publishedAt desc, p.id desc
            """)
    Slice<CommunityPost> searchPublished(@Param("status") PostStatus status,
                                         @Param("pattern") String pattern,
                                         @Param("cursorId") Long cursorId,
                                         Pageable pageable);


    @Query("""
            select p
              from CommunityPost p
             where p.authorId = :authorId
               and p.deletedAt is null
               and (:cursorId is null or p.id < :cursorId)
             order by p.id desc
            """)
    Slice<CommunityPost> findMine(@Param("authorId") Long authorId,
                                  @Param("cursorId") Long cursorId,
                                  Pageable pageable);

    @Query("""
            select p
              from CommunityPost p
             where p.status = :status
               and p.publishedAt is not null
               and p.deletedAt is null
             order by p.id desc
            """)
    Slice<CommunityPost> findPublishedSample(@Param("status") PostStatus status, Pageable pageable);

    @Query("""
            select p
              from CommunityPost p
             where p.status = :status
               and p.postType = :postType
               and p.publishedAt is not null
               and p.deletedAt is null
             order by p.id desc
            """)
    Slice<CommunityPost> findPublishedSampleByType(@Param("status") PostStatus status,
                                                   @Param("postType") PostType postType,
                                                   Pageable pageable);

    /** 资料页：某人已发布内容的倒序切片（匿名内容在服务层过滤，不在这里按布尔值筛）。 */
    Slice<CommunityPost> findByAuthorIdAndStatusAndDeletedAtIsNullOrderByIdDesc(
            Long authorId, PostStatus status, Pageable pageable);

    long countByAuthorIdAndStatusAndDeletedAtIsNull(Long authorId, PostStatus status);

    @Query("""
            select count(p) from CommunityPost p
             where p.authorId = :authorId and p.status = :status
               and p.deletedAt is null
               and p.publishedAt >= :from and p.publishedAt < :to
            """)
    long countPublishedBetween(@Param("authorId") Long authorId,
                               @Param("status") PostStatus status,
                               @Param("from") LocalDateTime from,
                               @Param("to") LocalDateTime to);

    /** 关注动态：只看我关注的人已发布的内容，按 id 倒序游标。 */
    @Query("""
            select p from CommunityPost p
             where p.status = :status
               and p.authorId in :authorIds
               and p.deletedAt is null
               and (:cursorId is null or p.id < :cursorId)
             order by p.id desc
            """)
    Slice<CommunityPost> findFollowingFeed(@Param("status") PostStatus status,
                                           @Param("authorIds") Collection<Long> authorIds,
                                           @Param("cursorId") Long cursorId,
                                           Pageable pageable);

    /** 后台内容审核列表：可按状态筛，按 id 倒序游标。 */
    @Query("""
            select p from CommunityPost p
             where p.deletedAt is null
               and (:status is null or p.status = :status)
               and (:cursorId is null or p.id < :cursorId)
             order by p.id desc
            """)
    Slice<CommunityPost> findAdminPosts(@Param("status") PostStatus status,
                                        @Param("cursorId") Long cursorId,
                                        Pageable pageable);

    @Query("""
            select p.quote from CommunityPost p
             where p.authorId = :authorId and p.status = :status
               and p.deletedAt is null and p.quote is not null
               and p.publishedAt >= :from and p.publishedAt < :to
             order by p.publishedAt desc
            """)
    List<String> findQuotesBetween(@Param("authorId") Long authorId,
                                  @Param("status") PostStatus status,
                                  @Param("from") LocalDateTime from,
                                  @Param("to") LocalDateTime to,
                                  Pageable pageable);
}
