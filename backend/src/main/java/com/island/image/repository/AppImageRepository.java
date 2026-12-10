package com.island.image.repository;

import com.island.image.domain.AppImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface AppImageRepository extends JpaRepository<AppImage, Long> {

    @Query("""
            select i
              from AppImage i
             where i.enabled = true
             order by i.sortNo asc, i.id asc
            """)
    List<AppImage> findEnabled();

    @Query("""
            select i
              from AppImage i
             where i.imageKey = :imageKey
               and i.enabled = true
             order by i.id asc
            """)
    List<AppImage> findEnabledByKey(String imageKey);

    default Optional<AppImage> findFirstEnabledByKey(String imageKey) {
        return findEnabledByKey(imageKey).stream().findFirst();
    }
}
