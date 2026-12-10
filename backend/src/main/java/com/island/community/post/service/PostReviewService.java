package com.island.community.post.service;

import com.island.common.support.Times;
import com.island.community.notification.service.NotificationService;
import com.island.community.post.domain.CommunityPost;
import com.island.community.post.domain.PostStatus;
import com.island.safety.dto.SafetyMatch;
import com.island.safety.service.SafetyRuleService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 机器审核：命中 safety_keyword 且 risk_level>=3 -> 待审；否则直接发布。
 */
@Service
@RequiredArgsConstructor
public class PostReviewService {

    private final SafetyRuleService safetyRuleService;
    private final NotificationService notificationService;

    public void review(CommunityPost post, String auditText) {
        SafetyMatch match = safetyRuleService.match(auditText);
        if (match != null && match.requiresReview()) {
            post.setStatus(PostStatus.PENDING_REVIEW);
            post.setReviewNote("held:risk_level=" + match.riskLevel());
            notificationService.onReview(post);
            return;
        }
        post.setStatus(PostStatus.PUBLISHED);
        post.setPublishedAt(Times.now());
        post.setReviewNote("auto-pass");
        notificationService.onReview(post);
    }
}
