package com.island.user.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.Items;
import com.island.common.auth.CurrentUser;
import com.island.community.follow.dto.FollowStateView;
import com.island.community.follow.service.FollowService;
import com.island.user.dto.UserViews.*;
import com.island.user.service.UserProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserProfileController {

    private final UserProfileService userProfileService;
    private final FollowService followService;

    @GetMapping("/search")
    public ApiResponse<Items<UserBriefView>> search(@CurrentUser Long userId,
                                                   @RequestParam String q) {
        return ApiResponse.ok(Items.of(userProfileService.search(userId, q)));
    }

    @GetMapping("/me/following")
    public ApiResponse<Items<UserBriefView>> following(@CurrentUser Long userId) {
        return ApiResponse.ok(Items.of(userProfileService.following(userId)));
    }

    @GetMapping("/me/followers")
    public ApiResponse<Items<UserBriefView>> followers(@CurrentUser Long userId) {
        return ApiResponse.ok(Items.of(userProfileService.followers(userId)));
    }

    @GetMapping("/{userNo}")
    public ApiResponse<UserProfileView> profile(@CurrentUser Long userId, @PathVariable String userNo) {
        return ApiResponse.ok(userProfileService.profile(userId, userNo));
    }

    @GetMapping("/{userNo}/posts")
    public ApiResponse<Items<ProfilePostItem>> posts(@CurrentUser Long userId,
                                                    @PathVariable String userNo) {
        return ApiResponse.ok(Items.of(userProfileService.posts(userId, userNo)));
    }

    @PostMapping("/{userNo}/follow")
    public ApiResponse<FollowStateView> follow(@CurrentUser Long userId, @PathVariable String userNo) {
        return ApiResponse.ok(followService.follow(userId, userNo));
    }

    @DeleteMapping("/{userNo}/follow")
    public ApiResponse<FollowStateView> unfollow(@CurrentUser Long userId, @PathVariable String userNo) {
        return ApiResponse.ok(followService.unfollow(userId, userNo));
    }
}
