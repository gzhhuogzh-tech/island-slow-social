package com.island.quote.repository;

import com.island.quote.domain.Quote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface QuoteRepository extends JpaRepository<Quote, Long> {

    @Query("""
            select q
              from Quote q
             where q.sceneCode = :scene
               and q.enabled = true
            """)
    List<Quote> findEnabledByScene(@Param("scene") String scene);
}
