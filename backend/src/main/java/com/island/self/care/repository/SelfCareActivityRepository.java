package com.island.self.care.repository;

import com.island.self.care.domain.SelfCareActivity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SelfCareActivityRepository extends JpaRepository<SelfCareActivity, Long> {

    List<SelfCareActivity> findAllByActiveTrueOrderByActivityTypeAscSortNoAsc();

    Optional<SelfCareActivity> findByIdAndActiveTrue(Long id);

    Optional<SelfCareActivity> findByActivityCode(String activityCode);
}
