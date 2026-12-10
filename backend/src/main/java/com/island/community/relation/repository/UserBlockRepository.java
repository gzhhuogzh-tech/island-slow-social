package com.island.community.relation.repository;

import com.island.community.relation.domain.UserBlock;
import com.island.community.relation.domain.UserBlockId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface UserBlockRepository extends JpaRepository<UserBlock, UserBlockId> {

    @Query("""
            select count(b)
              from UserBlock b
             where (b.id.blockerId = :userA and b.id.blockedId = :userB)
                or (b.id.blockerId = :userB and b.id.blockedId = :userA)
            """)
    long countEitherDirection(@Param("userA") Long userA, @Param("userB") Long userB);

    default boolean isBlockedEitherDirection(Long userA, Long userB) {
        return countEitherDirection(userA, userB) > 0;
    }

    @Query("""
            select b.id.blockedId
              from UserBlock b
             where b.id.blockerId = :blockerId
            """)
    List<Long> findBlockedIds(@Param("blockerId") Long blockerId);

    @Query("""
            select b.id.blockerId
              from UserBlock b
             where b.id.blockedId = :blockedId
            """)
    List<Long> findBlockerIds(@Param("blockedId") Long blockedId);

    @Query("""
            select b
              from UserBlock b
             where b.id.blockerId = :userId
                or b.id.blockedId = :userId
            """)
    List<UserBlock> findAllInvolving(@Param("userId") long userId);

    @Modifying
    @Query("""
            delete from UserBlock b
             where b.id.blockerId = :blockerId
               and b.id.blockedId = :blockedId
            """)
    int deleteBlock(@Param("blockerId") Long blockerId,
                    @Param("blockedId") Long blockedId);
}
