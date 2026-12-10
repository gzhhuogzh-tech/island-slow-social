package com.island.community.report.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.community.post.domain.CommunityPost;
import com.island.community.post.repository.CommunityPostRepository;
import com.island.community.report.domain.CommunityReport;
import com.island.community.report.dto.ReportCreateRequest;
import com.island.community.report.dto.ReportCreatedView;
import com.island.community.report.repository.CommunityReportRepository;
import com.island.user.domain.AppUser;
import com.island.user.repository.AppUserRepository;
import com.island.user.service.RegisteredUserGuard;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Service
@RequiredArgsConstructor
public class ReportService {

    private static final Set<String> REASON_CODES =
            Set.of("harassment", "privacy", "spam", "self_harm", "other");

    private final CommunityReportRepository reportRepository;
    private final CommunityPostRepository postRepository;
    private final AppUserRepository userRepository;
    private final RegisteredUserGuard registeredUserGuard;

    @Transactional
    public ReportCreatedView report(Long userId, ReportCreateRequest request) {
        // 举报要登录，避免游客反复举报刷量。
        registeredUserGuard.requireRegistered(userId, "登录后才能举报");
        String reasonCode = request.reasonCode().trim();
        if (!REASON_CODES.contains(reasonCode)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "reasonCode 取值不合法");
        }
        String description = request.description() == null || request.description().isBlank()
                ? null : request.description().trim();
        CommunityReport report;
        if (request.targetType() == 1) {
            CommunityPost post = postRepository.findByIdAndDeletedAtIsNull(request.targetId())
                    .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "内容不存在"));
            report = CommunityReport.onPost(userId, post.getId(), reasonCode, description);
        } else if (request.targetType() == 2) {
            AppUser target = userRepository.findById(request.targetId())
                    .filter(user -> !user.isDeleted())
                    .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "用户不存在"));
            report = CommunityReport.onUser(userId, target.getId(), reasonCode, description);
        } else {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "targetType 取 1 或 2");
        }
        return new ReportCreatedView(reportRepository.save(report).getId());
    }
}
