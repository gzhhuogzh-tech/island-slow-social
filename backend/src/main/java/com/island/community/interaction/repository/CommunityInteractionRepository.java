package com.island.community.interaction.repository;

import com.island.community.interaction.domain.CommunityInteraction;
import com.island.community.interaction.domain.CommunityInteractionId;
import com.island.community.interaction.domain.InteractionType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

public interface CommunityInteractionRepository
        extends JpaRepository<CommunityInteraction, CommunityInteractionId> {

    @Query("""
            select count(i)
              from CommunityInteraction i
             where i.id.postId = :postId
               and i.id.interactionType = :interactionType
            """)
    long countByPostAndType(@Param("postId") Long postId,
                            @Param("interactionType") Byte interactionType);

    @Modifying
    @Query("""
            delete from CommunityInteraction i
             where i.id.postId = :postId
               and i.id.userId = :userId
               and i.id.interactionType = :interactionType
            """)
    int deleteOne(@Param("postId") Long postId,
                  @Param("userId") Long userId,
                  @Param("interactionType") Byte interactionType);

    default long countByPostAndType(Long postId, InteractionType type) {
        return countByPostAndType(postId, (byte) type.code());
    }

    default int deleteOne(Long postId, Long userId, InteractionType type) {
        return deleteOne(postId, userId, (byte) type.code());
    }

    /**
     * 列表页一次聚合出所有内容的互动数，避免每篇 2 次 count 的 N+1。
     */
    @Query("""
            select new com.island.community.interaction.repository.InteractionCount(
                     i.id.postId, i.id.interactionType, count(i))
              from CommunityInteraction i
             where i.id.postId in :postIds
             group by i.id.postId, i.id.interactionType
            """)
    List<InteractionCount> countByPostIds(@Param("postIds") Collection<Long> postIds);

    @Query("""
            select i
              from CommunityInteraction i
             where i.id.postId = :postId
               and i.id.userId = :userId
            """)
    java.util.List<CommunityInteraction> findByPostAndUser(@Param("postId") Long postId,
                                                           @Param("userId") Long userId);

    @Query("""
            select i
              from CommunityInteraction i
             where i.id.userId = :userId
               and i.id.interactionType = :interactionType
               and (:cursorTime is null
                    or i.createdAt < :cursorTime
                    or (i.createdAt = :cursorTime and i.id.postId < :cursorPostId))
             order by i.createdAt desc, i.id.postId desc
            """)
    Slice<CommunityInteraction> findCollectedPage(@Param("userId") Long userId,
                                                  @Param("interactionType") Byte interactionType,
                                                  @Param("cursorTime") LocalDateTime cursorTime,
                                                  @Param("cursorPostId") Long cursorPostId,
                                                  Pageable pageable);
}
