package com.island.community.penpal.repository;

import com.island.community.penpal.domain.ConversationStatus;
import com.island.community.penpal.domain.PrivateConversation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PrivateConversationRepository extends JpaRepository<PrivateConversation, Long> {

    Optional<PrivateConversation> findByUserLowIdAndUserHighId(Long userLowId, Long userHighId);

    @Query("""
            select c
              from PrivateConversation c
             where c.status = :status
               and (c.userLowId = :userId or c.userHighId = :userId)
             order by c.id asc
            """)
    List<PrivateConversation> findMine(@Param("userId") Long userId,
                                       @Param("status") ConversationStatus status);

    @Query("""
            select c from PrivateConversation c
             where c.userLowId = :userId or c.userHighId = :userId
             order by coalesce(c.lastMessageAt, c.createdAt) desc
            """)
    List<PrivateConversation> findMineOrdered(@Param("userId") Long userId);
}
