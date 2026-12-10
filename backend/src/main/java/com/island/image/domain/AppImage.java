package com.island.image.domain;

import com.island.common.persistence.BooleanTinyintConverter;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * 场景图片映射：一个 key 可复用到多个场景，文件名只存名字，实际目录由服务端配置。
 */
@Getter
@Entity
@Table(name = "app_image")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AppImage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Column(name = "image_key", nullable = false, updatable = false, length = 48)
    private String imageKey;

    @Column(name = "scene_code", nullable = false, length = 24)
    private String sceneCode;

    @Column(name = "file_name", nullable = false, length = 128)
    private String fileName;

    @Column(name = "title", length = 64)
    private String title;

    @Column(name = "sort_no", nullable = false)
    private Integer sortNo;

    @Convert(converter = BooleanTinyintConverter.class)
    @Column(name = "is_enabled", nullable = false)
    private Boolean enabled;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
