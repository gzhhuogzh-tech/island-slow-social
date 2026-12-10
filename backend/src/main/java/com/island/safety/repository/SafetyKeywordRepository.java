package com.island.safety.repository;

import com.island.safety.domain.SafetyKeyword;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SafetyKeywordRepository extends JpaRepository<SafetyKeyword, Long> {

    List<SafetyKeyword> findAllByEnabledTrue();

    boolean existsByKeywordText(String keywordText);
}
