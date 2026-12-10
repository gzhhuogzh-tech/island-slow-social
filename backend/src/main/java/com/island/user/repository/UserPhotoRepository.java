package com.island.user.repository;

import com.island.user.domain.UserPhoto;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserPhotoRepository extends JpaRepository<UserPhoto, Long> {

    Optional<UserPhoto> findByIdAndUserIdAndDeletedAtIsNull(Long id, Long userId);

    Optional<UserPhoto> findByIdAndDeletedAtIsNull(Long id);

    List<UserPhoto> findByUserIdAndDeletedAtIsNullOrderByIdDesc(Long userId);

    long countByUserIdAndDeletedAtIsNull(Long userId);
}
