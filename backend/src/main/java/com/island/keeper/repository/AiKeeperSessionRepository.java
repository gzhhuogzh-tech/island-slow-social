package com.island.keeper.repository;

import com.island.keeper.domain.AiKeeperSession;
import com.island.keeper.domain.KeeperSessionStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AiKeeperSessionRepository extends JpaRepository<AiKeeperSession, Long> {

    Optional<AiKeeperSession> findByIdAndUserId(Long id, Long userId);

    boolean existsBySessionNo(String sessionNo);

    @Query("""
            select s from AiKeeperSession s
             where s.status = :status
             order by coalesce(s.lastActiveAt, s.startedAt) desc
            """)
    List<AiKeeperSession> findOpen(@Param("status") KeeperSessionStatus status, Pageable pageable);

    @Query("""
            select s from AiKeeperSession s
             order by coalesce(s.lastActiveAt, s.startedAt) desc
            """)
    List<AiKeeperSession> findRecent(Pageable pageable);

    @Query("select coalesce(max(s.id), 0) + 1 from AiKeeperSession s")
    long nextId();
}
