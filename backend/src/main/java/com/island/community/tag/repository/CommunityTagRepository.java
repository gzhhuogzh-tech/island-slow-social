package com.island.community.tag.repository;

import com.island.community.tag.domain.CommunityTag;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CommunityTagRepository extends JpaRepository<CommunityTag, Long> {

    Optional<CommunityTag> findByTagCode(String tagCode);

    boolean existsByTagCode(String tagCode);

    List<CommunityTag> findAllByActiveTrueOrderByTagGroupAscSortNoAsc();

    List<CommunityTag> findAllByIdIn(java.util.Collection<Long> ids);
}
