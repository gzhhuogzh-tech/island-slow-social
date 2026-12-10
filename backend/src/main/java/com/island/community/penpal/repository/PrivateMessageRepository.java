package com.island.community.penpal.repository;

import com.island.community.penpal.domain.PrivateMessage;
import com.island.community.penpal.domain.PrivateMessageStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PrivateMessageRepository extends JpaRepository<PrivateMessage, Long> {

    Optional<PrivateMessage> findByConversationIdAndSenderIdAndClientUuid(Long conversationId,
                                                                          Long senderId,
                                                                          String clientUuid);

    @Query("select max(m.seqNo) from PrivateMessage m where m.conversationId = :conversationId")
    Integer maxSeqNo(@Param("conversationId") Long conversationId);

    @Query("""
            select m from PrivateMessage m
             where m.conversationId = :conversationId
               and m.status = com.island.community.penpal.domain.PrivateMessageStatus.NORMAL
               and m.deliverAt is not null
               and m.deliverAt <= :now
               and m.seqNo > :afterSeq
             order by m.seqNo asc
            """)
    List<PrivateMessage> findVisibleAfterSeq(@Param("conversationId") Long conversationId,
                                             @Param("afterSeq") Integer afterSeq,
                                             @Param("now") LocalDateTime now);

    @Query("""
            select m from PrivateMessage m
             where m.conversationId = :conversationId
               and m.status = com.island.community.penpal.domain.PrivateMessageStatus.NORMAL
               and m.deliverAt is not null
               and m.deliverAt <= :now
             order by m.seqNo desc
            """)
    List<PrivateMessage> findLastVisible(@Param("conversationId") Long conversationId,
                                         @Param("now") LocalDateTime now,
                                         Pageable pageable);

    @Query("""
            select count(m)
              from PrivateMessage m
             where m.conversationId = :conversationId
               and m.senderId = :senderId
               and m.status = :status
               and m.createdAt >= :since
            """)
    long countSentSince(@Param("conversationId") Long conversationId,
                        @Param("senderId") Long senderId,
                        @Param("status") PrivateMessageStatus status,
                        @Param("since") LocalDateTime since);

    @Query("""
            select m
              from PrivateMessage m
             where m.conversationId = :conversationId
               and m.status = :status
               and m.deliverAt is not null
               and m.deliverAt <= :now
             order by m.deliverAt asc, m.id asc
            """)
    Slice<PrivateMessage> findDelivered(@Param("conversationId") Long conversationId,
                                        @Param("status") PrivateMessageStatus status,
                                        @Param("now") LocalDateTime now,
                                        Pageable pageable);

    @Query("""
            select new com.island.community.penpal.repository.ConversationUndeliveredCount(
                     m.conversationId, count(m))
              from PrivateMessage m
             where m.conversationId in :conversationIds
               and m.senderId = :senderId
               and m.status = :status
               and m.deliverAt > :now
             group by m.conversationId
            """)
    List<ConversationUndeliveredCount> countUndelivered(
            @Param("conversationIds") Collection<Long> conversationIds,
            @Param("senderId") Long senderId,
            @Param("status") PrivateMessageStatus status,
            @Param("now") LocalDateTime now);

    @Query("""
            select new com.island.community.penpal.repository.ConversationLastLetter(
                     m.conversationId, max(m.deliverAt))
              from PrivateMessage m
             where m.conversationId in :conversationIds
               and m.status = :status
               and m.deliverAt is not null
               and m.deliverAt <= :now
             group by m.conversationId
            """)
    List<ConversationLastLetter> findLastLetterAt(
            @Param("conversationIds") Collection<Long> conversationIds,
            @Param("status") PrivateMessageStatus status,
            @Param("now") LocalDateTime now);

    @Query("""
            select m
              from PrivateMessage m
             where m.deliverAt is not null
               and m.deliverAt <= :now
               and m.notified = false
               and m.status = :status
             order by m.deliverAt asc, m.id asc
            """)
    List<PrivateMessage> findDueUnnotified(@Param("now") LocalDateTime now,
                                           @Param("status") PrivateMessageStatus status,
                                           Pageable pageable);
}
