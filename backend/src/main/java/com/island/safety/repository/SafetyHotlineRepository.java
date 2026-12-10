package com.island.safety.repository;

import com.island.safety.domain.SafetyHotline;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SafetyHotlineRepository extends JpaRepository<SafetyHotline, Long> {

    List<SafetyHotline> findAllByActiveTrueOrderByPriorityAscIdAsc();

    Optional<SafetyHotline> findFirstByActiveTrueAndDefaultHotlineTrueOrderByPriorityAsc();

    Optional<SafetyHotline> findFirstByActiveTrueOrderByPriorityAsc();

    Optional<SafetyHotline> findByIdAndActiveTrue(Long id);
}
