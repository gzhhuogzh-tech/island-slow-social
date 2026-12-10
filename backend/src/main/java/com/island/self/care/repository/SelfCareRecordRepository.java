package com.island.self.care.repository;

import com.island.self.care.domain.SelfCareRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SelfCareRecordRepository extends JpaRepository<SelfCareRecord, Long> {

    Optional<SelfCareRecord> findByUserIdAndClientUuid(Long userId, String clientUuid);

    Optional<SelfCareRecord> findByIdAndUserId(Long id, Long userId);
}
