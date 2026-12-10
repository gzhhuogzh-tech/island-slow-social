package com.island.self.mood.repository;

import com.island.self.mood.domain.SelfMoodRecord;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface SelfMoodRecordRepository extends JpaRepository<SelfMoodRecord, Long> {

    Optional<SelfMoodRecord> findByUserIdAndClientUuid(Long userId, String clientUuid);

    Optional<SelfMoodRecord> findByIdAndUserIdAndDeletedAtIsNull(Long id, Long userId);

    Slice<SelfMoodRecord> findByUserIdAndDeletedAtIsNullOrderByOccurredAtDescIdDesc(
            Long userId, Pageable pageable);

    long countByUserIdAndDeletedAtIsNull(Long userId);

    List<SelfMoodRecord> findByUserIdAndDeletedAtIsNullAndOccurredAtBetweenOrderByOccurredAtAsc(
            Long userId, LocalDateTime from, LocalDateTime to);

    @Query("select coalesce(max(m.id), 0) + 1 from SelfMoodRecord m")
    long nextId();
}
