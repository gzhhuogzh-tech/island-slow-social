package com.island.admin.moderation.dto;

import com.island.community.tag.dto.TagView;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * 内容审核 / 举报台账的一组返回/请求体。
 * 说明：原先 8 个独立 DTO 文件合并在这里，减少文件数量；对外 JSON 字段完全不变。
 */
public final class ModerationViews {

    private ModerationViews() {
    }

    public record AdminPostItem(Long id, String postNo, int postType, String title,
                                String excerpt, int status, boolean isAnonymous,
                                String authorNo, String authorNickname, String authorAvatarUrl,
                                String reviewNote,
                                OffsetDateTime createdAt, OffsetDateTime publishedAt,
                                long reportCount) {
    }

    public record AdminPostDetail(AdminPostItem item, String stageReef, String stageAnchor,
                                  String stageCoast, String content, String quote,
                                  List<TagView> tags, Long reviewedBy,
                                  OffsetDateTime reviewedAt) {
    }

    public record AdminReviewRequest(
            @NotBlank(message = "action 不能为空") String action,
            @Size(max = 500, message = "审核说明最多 500 个字符") String note) {
    }

    public record AdminPostStatusView(int status, String reviewNote) {
    }

    public record AdminReportItem(Long id, int targetType, Long postId, String postNo,
                                  String postTitle, String postExcerpt, Long reportedUserId,
                                  String reporterNo, String reporterNickname,
                                  String reporterAvatarUrl, String reasonCode,
                                  String description, int status, OffsetDateTime createdAt,
                                  OffsetDateTime handledAt, String handleNote) {
    }

    public record AdminHandleReportRequest(
            @NotBlank(message = "action 不能为空") String action,
            @Size(max = 500, message = "处理说明最多 500 个字符") String note) {
    }

    public record AdminModerationSummary(long pendingPosts, long publishedPosts,
                                         long rejectedPosts, long offlinePosts,
                                         long openReports) {
    }
}
