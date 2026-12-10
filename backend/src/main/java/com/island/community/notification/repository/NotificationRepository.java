package com.island.community.notification.repository;

import com.island.community.notification.domain.Notification;
import com.island.community.notification.domain.NotificationType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    @Query("""
            select n
              from Notification n
             where n.userId = :userId
               and (:cursorId is null or n.id < :cursorId)
             order by n.id desc
            """)
    Slice<Notification> findPage(@Param("userId") Long userId,
                                 @Param("cursorId") Long cursorId,
                                 Pageable pageable);

    @Query("select count(n) from Notification n where n.userId = :userId and n.readFlag = false")
    long countUnread(@Param("userId") Long userId);

    boolean existsByIdAndUserId(Long id, Long userId);

    @Modifying
    @Query("""
            update Notification n
               set n.readFlag = true
             where n.id = :id
               and n.userId = :userId
            """)
    int markRead(@Param("id") Long id, @Param("userId") Long userId);

    @Modifying
    @Query("""
            update Notification n
               set n.readFlag = true
             where n.userId = :userId
               and n.readFlag = false
            """)
    int markAllRead(@Param("userId") Long userId);

    /**
     * 系统事件（审核）actor_id 为空，MySQL 唯一键对 NULL 不去重，只能先查后插。
     */
    boolean existsByUserIdAndTypeCodeAndPostIdAndActorIdIsNull(Long userId,
                                                               NotificationType typeCode,
                                                               Long postId);

    @Modifying
    @Query(value = """
            insert ignore into app_notification
                (user_id, type_code, actor_id, post_id, title_snapshot, is_read, created_at)
            values (:userId, :typeCode, :actorId, :postId, :titleSnapshot, 0, :createdAt)
            """, nativeQuery = true)
    int insertIgnore(@Param("userId") Long userId,
                     @Param("typeCode") String typeCode,
                     @Param("actorId") Long actorId,
                     @Param("postId") Long postId,
                     @Param("titleSnapshot") String titleSnapshot,
                     @Param("createdAt") LocalDateTime createdAt);
}
