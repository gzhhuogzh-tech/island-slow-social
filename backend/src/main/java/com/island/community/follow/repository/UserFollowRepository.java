package com.island.community.follow.repository;

import com.island.community.follow.domain.UserFollow;
import com.island.community.follow.domain.UserFollowId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface UserFollowRepository extends JpaRepository<UserFollow, UserFollowId> {

    @Query("""
            select count(f) from UserFollow f
             where f.id.followerId = :followerId and f.id.followedId = :followedId
            """)
    long countPair(@Param("followerId") Long followerId, @Param("followedId") Long followedId);

    default boolean existsByFollowerIdAndFollowedId(Long followerId, Long followedId) {
        return countPair(followerId, followedId) > 0;
    }

    @Query("select count(f) from UserFollow f where f.id.followedId = :followedId")
    long countByFollowedId(@Param("followedId") Long followedId);

    @Query("select count(f) from UserFollow f where f.id.followerId = :followerId")
    long countByFollowerId(@Param("followerId") Long followerId);

    @Query("""
            select f.id.followedId from UserFollow f
             where f.id.followerId = :userId
             order by f.createdAt desc
            """)
    java.util.List<Long> findFollowedIds(@Param("userId") Long userId);

    @Query("""
            select f.id.followerId from UserFollow f
             where f.id.followedId = :userId
             order by f.createdAt desc
            """)
    java.util.List<Long> findFollowerIds(@Param("userId") Long userId);

    @Modifying
    @Transactional
    @Query("""
            delete from UserFollow f
             where f.id.followerId = :followerId and f.id.followedId = :followedId
            """)
    void deleteByFollowerIdAndFollowedId(@Param("followerId") Long followerId,
                                         @Param("followedId") Long followedId);
}
