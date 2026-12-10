package com.island.user.dto;

import java.time.OffsetDateTime;

/**
 * 公开资料 / 找岛民 / 关注列表用的一组 DTO。
 * 说明：原先 3 个独立文件合并在这里，减少文件数量；对外 JSON 字段完全不变。
 */
public final class UserViews {

    private UserViews() {
    }

    public record UserProfileView(String userNo, String nickname, String bio, String avatarUrl,
                                  OffsetDateTime createdAt, long postCount,
                                  long followerCount, long followingCount,
                                  boolean isSelf, boolean isFollowing,
                                  int profileVisibility, int albumVisibility,
                                  boolean profileVisible, boolean albumVisible) {
    }

    public record ProfilePostItem(Long id, String postNo, int postType, String title,
                                  String excerpt, String quote, OffsetDateTime publishedAt) {
    }

    public record UserBriefView(String userNo, String nickname, String bio, String avatarUrl,
                                long postCount, long followerCount, long followingCount,
                                boolean isFollowing, boolean isSelf) {
    }
}
