package com.island.keeper.repository;

import com.island.keeper.domain.AiKeeperMessage;
import com.island.keeper.domain.KeeperMessageRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AiKeeperMessageRepository extends JpaRepository<AiKeeperMessage, Long> {

    Optional<AiKeeperMessage> findBySessionIdAndClientUuid(Long sessionId, String clientUuid);

    Optional<AiKeeperMessage> findFirstBySessionIdAndSeqNo(Long sessionId, Integer seqNo);

    Optional<AiKeeperMessage> findFirstBySessionIdOrderBySeqNoDesc(Long sessionId);

    List<AiKeeperMessage> findBySessionIdAndSeqNoGreaterThanOrderBySeqNoAsc(Long sessionId, Integer afterSeq);

    List<AiKeeperMessage> findBySessionIdOrderBySeqNoAsc(Long sessionId);

    @Query("select coalesce(max(m.seqNo), 0) from AiKeeperMessage m where m.sessionId = :sessionId")
    int maxSeqNo(@Param("sessionId") Long sessionId);

    @Query("""
            select coalesce(max(m.seqNo), 0) from AiKeeperMessage m
             where m.sessionId = :sessionId and m.role = :role
            """)
    int maxSeqNoByRole(@Param("sessionId") Long sessionId, @Param("role") KeeperMessageRole role);

    @Query("""
            select count(m) from AiKeeperMessage m
             where m.sessionId = :sessionId and m.role = :role and m.seqNo > :seqNo
            """)
    int countBySessionIdAndRoleAndSeqNoGreaterThan(@Param("sessionId") Long sessionId,
                                                   @Param("role") KeeperMessageRole role,
                                                   @Param("seqNo") int seqNo);
}
