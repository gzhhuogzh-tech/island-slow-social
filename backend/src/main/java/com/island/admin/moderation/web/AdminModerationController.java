package com.island.admin.moderation.web;

import com.island.admin.moderation.dto.ModerationViews.*;
import com.island.admin.moderation.service.AdminModerationService;
import com.island.common.api.ApiResponse;
import com.island.common.api.CursorPage;
import com.island.common.api.Items;
import com.island.common.auth.CurrentAdmin;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/moderation")
@RequiredArgsConstructor
public class AdminModerationController {

    private final AdminModerationService moderationService;

    @GetMapping("/summary")
    public ApiResponse<AdminModerationSummary> summary(@CurrentAdmin Long adminId) {
        return ApiResponse.ok(moderationService.summary(adminId));
    }

    @GetMapping("/posts")
    public ApiResponse<CursorPage<AdminPostItem>> posts(
            @CurrentAdmin Long adminId,
            @RequestParam(defaultValue = "pending") String status,
            @RequestParam(required = false) Long cursor,
            @RequestParam(defaultValue = "20") int limit) {
        return ApiResponse.ok(moderationService.posts(adminId, status, cursor, limit));
    }

    @GetMapping("/posts/{id}")
    public ApiResponse<AdminPostDetail> post(@CurrentAdmin Long adminId, @PathVariable Long id) {
        return ApiResponse.ok(moderationService.post(adminId, id));
    }

    @PostMapping("/posts/{id}/review")
    public ApiResponse<AdminPostStatusView> review(@CurrentAdmin Long adminId, @PathVariable Long id,
                                                   @Valid @RequestBody AdminReviewRequest request) {
        return ApiResponse.ok(moderationService.review(adminId, id, request.action(), request.note()));
    }

    @PostMapping("/posts/{id}/offline")
    public ApiResponse<AdminPostStatusView> offline(@CurrentAdmin Long adminId, @PathVariable Long id,
                                                    @RequestBody(required = false) AdminReviewRequest request) {
        return ApiResponse.ok(moderationService.offline(adminId, id,
                request == null ? null : request.note()));
    }

    @GetMapping("/reports")
    public ApiResponse<Items<AdminReportItem>> reports(
            @CurrentAdmin Long adminId,
            @RequestParam(defaultValue = "open") String status,
            @RequestParam(defaultValue = "50") int limit) {
        return ApiResponse.ok(moderationService.reports(adminId, status, limit));
    }

    @PostMapping("/reports/{id}/handle")
    public ApiResponse<AdminReportItem> handleReport(@CurrentAdmin Long adminId,
                                                     @PathVariable Long id,
                                                     @Valid @RequestBody AdminHandleReportRequest request) {
        return ApiResponse.ok(moderationService.handleReport(adminId, id, request.action(), request.note()));
    }
}
