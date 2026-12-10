package com.island.community.follow.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.community.follow.domain.UserFollow;
import com.island.community.follow.dto.FollowStateView;
import com.island.community.follow.repository.UserFollowRepository;
import com.island.user.domain.AppUser;
import com.island.user.repository.AppUserRepository;
import com.island.user.service.RegisteredUserGuard;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class FollowService {

    private final UserFollowRepository followRepository;
    private final AppUserRepository userRepository;
    private final RegisteredUserGuard registeredUserGuard;

    @Transactional
    public FollowStateView follow(Long followerId, String targetUserNo) {
        AppUser target = requireTarget(targetUserNo);
        if (followerId.equals(target.getId())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "不能关注自己");
        }
        registeredUserGuard.requireRegistered(followerId, "登录后才能关注");
        if (!followRepository.existsByFollowerIdAndFollowedId(followerId, target.getId())) {
            try {
                followRepository.saveAndFlush(new UserFollow(followerId, target.getId()));
            } catch (DataIntegrityViolationException ignored) {
                // 并发重复关注：唯一键兜底，状态仍返回已关注
            }
        }
        return state(followerId, target.getId());
    }

    @Transactional
    public FollowStateView unfollow(Long followerId, String targetUserNo) {
        AppUser target = requireTarget(targetUserNo);
        registeredUserGuard.requireRegistered(followerId, "登录后才能关注");
        followRepository.deleteByFollowerIdAndFollowedId(followerId, target.getId());
        return state(followerId, target.getId());
    }

    @Transactional(readOnly = true)
    public FollowStateView state(Long viewerId, Long targetUserId) {
        long followerCount = followRepository.countByFollowedId(targetUserId);
        long followingCount = followRepository.countByFollowerId(targetUserId);
        boolean following = viewerId != null && !viewerId.equals(targetUserId)
                && followRepository.existsByFollowerIdAndFollowedId(viewerId, targetUserId);
        return new FollowStateView(following, followerCount, followingCount);
    }

    private AppUser requireTarget(String userNo) {
        String no = userNo == null ? "" : userNo.trim();
        return userRepository.findByUserNoAndDeletedAtIsNull(no)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "岛上没有这个人"));
    }
}
