package com.island.self.glimmer.repository;

import com.island.self.glimmer.domain.SelfGlimmerNote;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.Optional;

public interface SelfGlimmerNoteRepository extends JpaRepository<SelfGlimmerNote, Long> {

    Optional<SelfGlimmerNote> findByUserIdAndClientUuid(Long userId, String clientUuid);

    Optional<SelfGlimmerNote> findByIdAndUserId(Long id, Long userId);

    Slice<SelfGlimmerNote> findByUserIdAndDeletedAtIsNullOrderByIdDesc(Long userId, Pageable pageable);

    Slice<SelfGlimmerNote> findByUserIdAndDeletedAtIsNullAndIdLessThanOrderByIdDesc(
            Long userId, Long cursor, Pageable pageable);

    long countByUserIdAndDeletedAtIsNull(Long userId);

    long countByUserIdAndDeletedAtIsNullAndOccurredAtBetween(Long userId,
                                                              LocalDateTime from,
                                                              LocalDateTime to);
}

