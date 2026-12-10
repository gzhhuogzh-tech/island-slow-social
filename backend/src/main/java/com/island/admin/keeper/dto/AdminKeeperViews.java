package com.island.admin.keeper.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.time.LocalDate;
import java.util.List;

/**
 * 守岛人接线台的一组返回/请求体。
 * 说明：原先 8 个独立 DTO 文件合并在这里，减少文件数量；对外 JSON 字段完全不变。
 */
public final class AdminKeeperViews {

    private AdminKeeperViews() {
    }

    public record AdminKeeperSessionItem(Long id, String sessionNo, Long userId, String userNo,
                                        String nickname, String userAvatarUrl, String mode,
                                        int serviceMode, int status,
                                        String moodCode, OffsetDateTime startedAt,
                                        OffsetDateTime lastActiveAt, String lastMessage,
                                        OffsetDateTime lastMessageAt, int unreadCount) {
    }

    public record AdminKeeperMoodView(String moodCode, Integer intensity, String note,
                                      OffsetDateTime occurredAt) {
    }

    public record AdminKeeperGlimmerView(String content, String capsuleCode, LocalDate noteDate) {
    }

    public record AdminKeeperUserView(String userNo, String nickname, String bio,
                                      String avatarUrl, boolean registered,
                                      OffsetDateTime createdAt,
                                      long postCount, long glimmerCount, long moodCount,
                                      String todayMood,
                                      List<AdminKeeperMoodView> recentMoods,
                                      List<AdminKeeperGlimmerView> recentGlimmers) {
    }

    public record AdminKeeperMessageView(long id, int seqNo, int role, Long adminId,
                                         String content, int riskLevel, boolean blocked,
                                         OffsetDateTime createdAt) {
    }

    public record AdminKeeperSessionDetail(AdminKeeperSessionItem session,
                                           AdminKeeperUserView user,
                                           List<AdminKeeperMessageView> messages) {
    }

    public record AdminKeeperReplyRequest(
            @NotBlank(message = "content 不能为空")
            @Size(max = 4000, message = "回复最多 4000 个字符") String content) {
    }

    public record AdminKeeperReplyView(AdminKeeperMessageView message,
                                       AdminKeeperSessionItem session) {
    }
}
