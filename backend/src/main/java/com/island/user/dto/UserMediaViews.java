package com.island.user.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * 头像 / 相册 / 隐私接口的请求与返回体（合并成一个文件）。
 * 隐私档位：0 公开，1 仅自己。
 */
public final class UserMediaViews {

    private UserMediaViews() {
    }

    public record UserPhotoItem(Long id, String url, OffsetDateTime createdAt) {
    }

    public record UserPhotosView(boolean visible, boolean isSelf, List<UserPhotoItem> photos) {
    }

    public record UpdatePrivacyRequest(
            @Min(value = 0, message = "profileVisibility 只能是 0 或 1")
            @Max(value = 1, message = "profileVisibility 只能是 0 或 1") Integer profileVisibility,
            @Min(value = 0, message = "albumVisibility 只能是 0 或 1")
            @Max(value = 1, message = "albumVisibility 只能是 0 或 1") Integer albumVisibility) {
    }

    public record PrivacyView(int profileVisibility, int albumVisibility) {
    }
}
