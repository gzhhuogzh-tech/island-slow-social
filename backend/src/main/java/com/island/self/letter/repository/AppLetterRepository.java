package com.island.self.letter.repository;

import com.island.self.letter.domain.AppLetter;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface AppLetterRepository extends JpaRepository<AppLetter, Long> {

    List<AppLetter> findByUserIdOrderByDeliverAtAscIdAsc(Long userId);

    @Query("""
            select l
              from AppLetter l
             where l.deliverAt <= :now
               and l.notified = false
             order by l.deliverAt asc, l.id asc
            """)
    List<AppLetter> findDueUnnotified(@Param("now") LocalDateTime now, Pageable pageable);
}
