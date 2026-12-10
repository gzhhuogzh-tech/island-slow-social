package com.island.user.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * 个人相册照片：文件存磁盘，表里只放文件名/类型；visibility 由 app_user.album_visibility 统一控制。
 */
@Getter
@Setter
@Entity
@Table(name = "user_photo")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserPhoto {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "file_name", nullable = false, length = 160)
    private String fileName;

    @Column(name = "content_type", nullable = false, length = 64)
    private String contentType;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    public UserPhoto(Long userId, String fileName, String contentType) {
        this.userId = userId;
        this.fileName = fileName;
        this.contentType = contentType;
    }

    public boolean isDeleted() {
        return deletedAt != null;
    }
}
