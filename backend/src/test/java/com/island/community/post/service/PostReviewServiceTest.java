package com.island.community.post.service;

import com.island.community.notification.service.NotificationService;
import com.island.community.post.domain.CommunityPost;
import com.island.community.post.domain.PostSourceType;
import com.island.community.post.domain.PostStatus;
import com.island.community.post.domain.PostType;
import com.island.safety.dto.SafetyMatch;
import com.island.safety.service.SafetyRuleService;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PostReviewServiceTest {

    @Test
    void highRiskContentStopsAtPendingReview() {
        SafetyRuleService safety = mock(SafetyRuleService.class);
        NotificationService notifications = mock(NotificationService.class);
        when(safety.match("高风险")).thenReturn(new SafetyMatch(
                List.of("高风险"), "self_harm", 3, 1, "高风险"));
        CommunityPost post = post();

        new PostReviewService(safety, notifications).review(post, "高风险");

        assertEquals(PostStatus.PENDING_REVIEW, post.getStatus());
        assertEquals("held:risk_level=3", post.getReviewNote());
        verify(notifications).onReview(post);
    }

    @Test
    void normalContentIsPublishedImmediately() {
        SafetyRuleService safety = mock(SafetyRuleService.class);
        NotificationService notifications = mock(NotificationService.class);
        when(safety.match("普通内容")).thenReturn(null);
        CommunityPost post = post();

        new PostReviewService(safety, notifications).review(post, "普通内容");

        assertEquals(PostStatus.PUBLISHED, post.getStatus());
        assertNotNull(post.getPublishedAt());
        assertEquals("auto-pass", post.getReviewNote());
    }

    private CommunityPost post() {
        return new CommunityPost("ISL-P-000001", 1L, PostType.DRIFT_BOTTLE,
                PostSourceType.USER);
    }
}
