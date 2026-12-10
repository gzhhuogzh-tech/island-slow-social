package com.island.copy.repository;

import com.island.copy.domain.AppCopy;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AppCopyRepository extends JpaRepository<AppCopy, Long> {

    @Query("""
            select c
              from AppCopy c
             where c.enabled = true
             order by c.sortNo asc, c.id asc
            """)
    List<AppCopy> findEnabled();

    @Query("""
            select c
              from AppCopy c
             where c.copyKey = :copyKey
               and c.enabled = true
            """)
    Optional<AppCopy> findEnabledByKey(@Param("copyKey") String copyKey);
}
