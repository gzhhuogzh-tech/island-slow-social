package com.island.admin.moderation.service;

import com.island.admin.moderation.dto.ModerationViews.*;
import com.island.admin.service.AdminAuthService;
import com.island.common.api.ApiException;
import com.island.common.api.CursorPage;
import com.island.common.api.ErrorCode;
import com.island.common.api.Items;
import com.island.common.support.Times;
import com.island.community.notification.service.NotificationService;
import com.island.community.post.domain.CommunityPost;
import com.island.community.post.domain.PostStatus;
import com.island.community.post.repository.CommunityPostRepository;
import com.island.community.report.domain.CommunityReport;
import com.island.community.report.domain.ReportStatus;
import com.island.community.report.repository.CommunityReportRepository;
import com.island.community.tag.domain.CommunityPostTag;
import com.island.community.tag.domain.CommunityTag;
import com.island.community.tag.dto.TagView;
import com.island.community.tag.repository.CommunityPostTagRepository;
import com.island.community.tag.repository.CommunityTagRepository;
import com.island.user.domain.AppUser;
import com.island.user.repository.AppUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 内容审核台：待审/已发布/已驳回/已下架故事，通过/驳回/下架；举报台账：查看与处理。
 */
@Service
@RequiredArgsConstructor
public class AdminModerationService {

    private static final int MAX_LIMIT = 50;
    private static final int EXCERPT_LENGTH = 90;
    private static final int MAX_NOTE_LENGTH = 500;

    private final AdminAuthService adminAuthService;
    private final CommunityPostRepository postRepository;
    private final CommunityReportRepository reportRepository;
    private final AppUserRepository userRepository;
    private final CommunityPostTagRepository postTagRepository;
    private final CommunityTagRepository tagRepository;
    private final NotificationService notificationService;

    @Transactional(readOnly = true)
    public CursorPage<AdminPostItem> posts(Long adminId, String statusFilter, Long cursor, int limit) {
        adminAuthService.requireActive(adminId);
        PostStatus status = parsePostStatus(statusFilter);
        int size = Math.max(1, Math.min(limit, MAX_LIMIT));
        Slice<CommunityPost> slice = postRepository.findAdminPosts(status, cursor,
                PageRequest.of(0, size));
        List<CommunityPost> rows = slice.getContent();
        Map<Long, AppUser> users = users(rows);
        List<AdminPostItem> items = rows.stream()
                .map(post -> toItem(post, users.get(post.getAuthorId()),
                        reportRepository.countByPostId(post.getId())))
                .toList();
        Long nextCursor = slice.hasNext() && !rows.isEmpty()
                ? rows.get(rows.size() - 1).getId() : null;
        return CursorPage.of(items, nextCursor, slice.hasNext());
    }

    @Transactional(readOnly = true)
    public AdminPostDetail post(Long adminId, Long postId) {
        adminAuthService.requireActive(adminId);
        CommunityPost post = requirePost(postId);
        AppUser author = post.getAuthorId() == null ? null
                : userRepository.findById(post.getAuthorId()).orElse(null);
        AdminPostItem item = toItem(post, author, reportRepository.countByPostId(postId));
        return new AdminPostDetail(item, post.getStageReef(), post.getStageAnchor(),
                post.getStageCoast(), post.getContent(), post.getQuote(), tags(postId),
                post.getReviewedBy(),
                post.getReviewedAt() == null ? null : Times.toOffset(post.getReviewedAt()));
    }

    /** 通过 / 驳回；驳回会通知作者（复用 REVIEW_REJECT 通知）。 */
    @Transactional
    public AdminPostStatusView review(Long adminId, Long postId, String action, String note) {
        adminAuthService.requireActive(adminId);
        CommunityPost post = requirePost(postId);
        String cleanAction = action == null ? "" : action.trim().toLowerCase();
        String cleanNote = note == null ? null : note.trim();
        if (cleanNote != null && cleanNote.length() > MAX_NOTE_LENGTH) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "审核说明最多 500 个字符");
        }
        if (post.getStatus() == PostStatus.DRAFT) {
            throw new ApiException(ErrorCode.CONFLICT, "草稿不能直接审核，作者还没提交");
        }
        LocalDateTime now = Times.now();
        switch (cleanAction) {
            case "approve" -> {
                if (post.getStatus() == PostStatus.PUBLISHED) {
                    throw new ApiException(ErrorCode.CONFLICT, "内容已经是发布状态");
                }
                post.setStatus(PostStatus.PUBLISHED);
                if (post.getPublishedAt() == null) {
                    post.setPublishedAt(now);
                }
                post.setReviewNote(blankToDefault(cleanNote, "manual-pass"));
                post.setReviewedBy(adminId);
                post.setReviewedAt(now);
                notificationService.onReview(post);
            }
            case "reject" -> {
                post.setStatus(PostStatus.REJECTED);
                post.setReviewNote(blankToDefault(cleanNote, "manual-reject"));
                post.setReviewedBy(adminId);
                post.setReviewedAt(now);
                notificationService.onReview(post);
            }
            default -> throw new ApiException(ErrorCode.VALIDATION_FAILED, "action 取 approve / reject");
        }
        postRepository.save(post);
        return new AdminPostStatusView(post.getStatus().code(), post.getReviewNote());
    }

    @Transactional
    public AdminPostStatusView offline(Long adminId, Long postId, String note) {
        adminAuthService.requireActive(adminId);
        CommunityPost post = requirePost(postId);
        String cleanNote = note == null ? null : note.trim();
        if (cleanNote != null && cleanNote.length() > MAX_NOTE_LENGTH) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "说明最多 500 个字符");
        }
        if (post.getStatus() == PostStatus.DRAFT) {
            throw new ApiException(ErrorCode.CONFLICT, "草稿不用下架");
        }
        post.setStatus(PostStatus.OFFLINE);
        post.setReviewNote(blankToDefault(cleanNote, "admin-offline"));
        post.setReviewedBy(adminId);
        post.setReviewedAt(Times.now());
        postRepository.save(post);
        return new AdminPostStatusView(post.getStatus().code(), post.getReviewNote());
    }

    @Transactional(readOnly = true)
    public Items<AdminReportItem> reports(Long adminId, String statusFilter, int limit) {
        adminAuthService.requireActive(adminId);
        ReportStatus status = parseReportStatus(statusFilter);
        int size = Math.max(1, Math.min(limit, MAX_LIMIT));
        Slice<CommunityReport> slice = reportRepository.findAdminReports(status,
                PageRequest.of(0, size));
        List<CommunityReport> rows = slice.getContent();
        Map<Long, CommunityPost> posts = posts(rows);
        Map<Long, AppUser> users = reportUsers(rows);
        return Items.of(rows.stream()
                .map(report -> toReportItem(report, posts, users))
                .toList());
    }

    @Transactional
    public AdminReportItem handleReport(Long adminId, Long reportId, String action, String note) {
        adminAuthService.requireActive(adminId);
        CommunityReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "举报不存在"));
        String cleanAction = action == null ? "" : action.trim().toLowerCase();
        String cleanNote = note == null ? null : note.trim();
        if (cleanNote != null && cleanNote.length() > MAX_NOTE_LENGTH) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "处理说明最多 500 个字符");
        }
        if ("handled".equals(cleanAction)) {
            report.setStatus(ReportStatus.HANDLED);
        } else if ("rejected".equals(cleanAction)) {
            report.setStatus(ReportStatus.REJECTED);
        } else {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "action 取 handled / rejected");
        }
        report.setHandledBy(adminId);
        report.setHandledAt(Times.now());
        report.setHandleNote(blankToDefault(cleanNote, null));
        reportRepository.save(report);
        CommunityPost post = report.getPostId() == null ? null
                : postRepository.findById(report.getPostId()).orElse(null);
        AppUser reporter = userRepository.findById(report.getReporterId()).orElse(null);
        Map<Long, CommunityPost> posts = new HashMap<>();
        if (post != null) posts.put(post.getId(), post);
        Map<Long, AppUser> users = new HashMap<>();
        if (reporter != null) users.put(reporter.getId(), reporter);
        return toReportItem(report, posts, users);
    }

    @Transactional(readOnly = true)
    public AdminModerationSummary summary(Long adminId) {
        adminAuthService.requireActive(adminId);
        return new AdminModerationSummary(
                postRepository.countByStatusAndDeletedAtIsNull(PostStatus.PENDING_REVIEW),
                postRepository.countByStatusAndDeletedAtIsNull(PostStatus.PUBLISHED),
                postRepository.countByStatusAndDeletedAtIsNull(PostStatus.REJECTED),
                postRepository.countByStatusAndDeletedAtIsNull(PostStatus.OFFLINE),
                reportRepository.countByStatus(ReportStatus.PENDING));
    }

    private CommunityPost requirePost(Long postId) {
        return postRepository.findByIdAndDeletedAtIsNull(postId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "内容不存在"));
    }

    private AdminPostItem toItem(CommunityPost post, AppUser author, long reportCount) {
        return new AdminPostItem(post.getId(), post.getPostNo(), post.getPostType().code(),
                post.getTitle(), excerpt(post), post.getStatus().code(),
                Boolean.TRUE.equals(post.getAnonymous()),
                author == null ? null : author.getUserNo(),
                author == null ? (Boolean.TRUE.equals(post.getAnonymous()) ? "匿名" : post.getAuthorAlias())
                        : author.getNickname(),
                author == null || Boolean.TRUE.equals(post.getAnonymous()) ? null : author.getAvatarUrl(),
                post.getReviewNote(),
                post.getCreatedAt() == null ? null : Times.toOffset(post.getCreatedAt()),
                post.getPublishedAt() == null ? null : Times.toOffset(post.getPublishedAt()),
                reportCount);
    }

    private AdminReportItem toReportItem(CommunityReport report, Map<Long, CommunityPost> posts,
                                         Map<Long, AppUser> users) {
        CommunityPost post = report.getPostId() == null ? null : posts.get(report.getPostId());
        AppUser reporter = users.get(report.getReporterId());
        int targetType = report.getPostId() != null ? 1
                : report.getReportedUserId() != null ? 2 : 3;
        return new AdminReportItem(report.getId(), targetType, report.getPostId(),
                post == null ? null : post.getPostNo(),
                post == null ? null : post.getTitle(),
                post == null ? null : excerpt(post),
                report.getReportedUserId(),
                reporter == null ? null : reporter.getUserNo(),
                reporter == null ? null : reporter.getNickname(),
                reporter == null ? null : reporter.getAvatarUrl(),
                report.getReasonCode(), report.getDescription(), report.getStatus().code(),
                report.getCreatedAt() == null ? null : Times.toOffset(report.getCreatedAt()),
                report.getHandledAt() == null ? null : Times.toOffset(report.getHandledAt()),
                report.getHandleNote());
    }

    private List<TagView> tags(Long postId) {
        List<CommunityPostTag> links = postTagRepository.findByPostIds(List.of(postId));
        if (links.isEmpty()) {
            return List.of();
        }
        Set<Long> tagIds = new LinkedHashSet<>();
        links.forEach(link -> tagIds.add(link.getId().getTagId()));
        Map<Long, CommunityTag> tags = new HashMap<>();
        tagRepository.findAllByIdIn(tagIds).forEach(tag -> tags.put(tag.getId(), tag));
        List<TagView> result = new ArrayList<>();
        for (CommunityPostTag link : links) {
            CommunityTag tag = tags.get(link.getId().getTagId());
            if (tag != null) {
                result.add(TagView.from(tag));
            }
        }
        return result;
    }

    private Map<Long, AppUser> users(List<CommunityPost> rows) {
        Set<Long> ids = new LinkedHashSet<>();
        rows.forEach(post -> {
            if (post.getAuthorId() != null) ids.add(post.getAuthorId());
        });
        Map<Long, AppUser> result = new HashMap<>();
        userRepository.findAllById(ids).forEach(user -> result.put(user.getId(), user));
        return result;
    }

    private Map<Long, CommunityPost> posts(List<CommunityReport> rows) {
        Set<Long> ids = new LinkedHashSet<>();
        rows.forEach(report -> {
            if (report.getPostId() != null) ids.add(report.getPostId());
        });
        Map<Long, CommunityPost> result = new HashMap<>();
        if (ids.isEmpty()) return result;
        postRepository.findAllById(ids).forEach(post -> result.put(post.getId(), post));
        return result;
    }

    private Map<Long, AppUser> reportUsers(List<CommunityReport> rows) {
        Set<Long> ids = new LinkedHashSet<>();
        rows.forEach(report -> {
            ids.add(report.getReporterId());
            if (report.getReportedUserId() != null) ids.add(report.getReportedUserId());
        });
        Map<Long, AppUser> result = new HashMap<>();
        userRepository.findAllById(ids).forEach(user -> result.put(user.getId(), user));
        return result;
    }

    private String excerpt(CommunityPost post) {
        String raw = post.getPostType().code() == 1
                ? (post.getStageReef() == null ? "" : post.getStageReef())
                : (post.getContent() == null ? "" : post.getContent());
        String text = raw.replaceAll("\\s+", " ").trim();
        return text.length() > EXCERPT_LENGTH ? text.substring(0, EXCERPT_LENGTH) + "…" : text;
    }

    private PostStatus parsePostStatus(String filter) {
        String value = filter == null ? "" : filter.trim().toLowerCase();
        return switch (value) {
            case "pending", "pending_review" -> PostStatus.PENDING_REVIEW;
            case "published" -> PostStatus.PUBLISHED;
            case "rejected" -> PostStatus.REJECTED;
            case "offline" -> PostStatus.OFFLINE;
            case "draft" -> PostStatus.DRAFT;
            default -> null;
        };
    }

    private ReportStatus parseReportStatus(String filter) {
        String value = filter == null ? "" : filter.trim().toLowerCase();
        return switch (value) {
            case "open", "pending" -> ReportStatus.PENDING;
            case "processing" -> ReportStatus.PROCESSING;
            case "handled" -> ReportStatus.HANDLED;
            case "rejected" -> ReportStatus.REJECTED;
            default -> null;
        };
    }

    private String blankToDefault(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }
}
