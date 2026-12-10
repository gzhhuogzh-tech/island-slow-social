package com.island.safety.repository;

import com.island.safety.domain.SafetyEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SafetyEventRepository extends JpaRepository<SafetyEvent, Long> {

    @Query("select coalesce(max(e.id), 0) + 1 from SafetyEvent e")
    long nextId();
}
