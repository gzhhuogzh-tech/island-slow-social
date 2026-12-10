package com.island.user.repository;

import com.island.user.domain.AppUser;
import com.island.user.domain.UserStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {

    Optional<AppUser> findByUserNoAndDeletedAtIsNull(String userNo);

    boolean existsByUserNo(String userNo);

    @Query("""
            select u
              from AppUser u
             where u.id = :id
               and u.status = :status
               and u.deletedAt is null
            """)
    Optional<AppUser> findActiveById(@Param("id") Long id,
                                     @Param("status") UserStatus status);

    Slice<AppUser> findByNicknameContainingAndDeletedAtIsNull(String nickname, Pageable pageable);

    @Query("select coalesce(max(u.id), 0) + 1 from AppUser u")
    long nextId();
}
