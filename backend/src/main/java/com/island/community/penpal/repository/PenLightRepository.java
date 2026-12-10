package com.island.community.penpal.repository;

import com.island.community.penpal.domain.PenLight;
import com.island.community.penpal.domain.PenLightStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PenLightRepository extends JpaRepository<PenLight, Long> {

    Optional<PenLight> findByFromUserIdAndToUserId(Long fromUserId, Long toUserId);

    List<PenLight> findByToUserIdAndStatusOrderByCreatedAtAscIdAsc(Long toUserId,
                                                                   PenLightStatus status);
}
