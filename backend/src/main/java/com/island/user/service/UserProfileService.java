package com.island.user.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.support.Times;
import com.island.community.follow.repository.UserFollowRepository;
import com.island.community.follow.service.FollowService;
import com.island.community.post.domain.CommunityPost;
import com.island.community.post.domain.PostStatus;
import com.island.community.post.repository.CommunityPostRepository;
import com.island.user.domain.AppUser;
import com.island.user.dto.UserViews.*;
import com.island.user.repository.AppUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * 公开资料页、找岛民、关注/关注者列表。
 * 匿名故事不进入资料页；找岛民只按昵称模糊或岛号精确匹配，不暴露登录名。
 */
@Service
@RequiredArgsConstructor
public class UserProfileService {

    private static final int MAX_PROFILE_POSTS = 20;
    private static final int EXCERPT_LENGTH = 90;
    private static final int SEARCH_LIMIT = 12;
    private static final Pattern USER_NO_PATTERN = Pattern.compile("^ISL-\\d{1,8}$", Pattern.CASE_INSENSITIVE);

    private final AppUserRepository userRepository;
    private final CommunityPostRepository postRepository;
    private final FollowService followService;
    private final UserFollowRepository followRepository;

    @Transactional(readOnly = true)
    public UserProfileView profile(Long viewerId, String userNo) {
        AppUser user = requireUser(userNo);
        var followState = followService.state(viewerId, user.getId());
        long postCount = postRepository.countByAuthorIdAndStatusAndDeletedAtIsNull(
                user.getId(), PostStatus.PUBLISHED);
        boolean isSelf = viewerId != null && viewerId.equals(user.getId());
        boolean profileVisible = UserMediaService.profileVisible(viewerId, user);
        boolean albumVisible = UserMediaService.albumVisible(viewerId, user);
        return new UserProfileView(user.getUserNo(), user.getNickname(),
                profileVisible ? user.getBio() : null, user.getAvatarUrl(),
                user.getCreatedAt() == null ? null : Times.toOffset(user.getCreatedAt()),
                postCount, followState.followerCount(), followState.followingCount(),
                isSelf, followState.following(), user.getProfileVisibility(),
                user.getAlbumVisibility(), profileVisible, albumVisible);
    }

    @Transactional(readOnly = true)
    public List<ProfilePostItem> posts(Long viewerId, String userNo) {
        AppUser user = requireUser(userNo);
        return postRepository
                .findByAuthorIdAndStatusAndDeletedAtIsNullOrderByIdDesc(user.getId(),
                        PostStatus.PUBLISHED, PageRequest.of(0, MAX_PROFILE_POSTS * 2))
                .getContent().stream()
                .filter(post -> !Boolean.TRUE.equals(post.getAnonymous()))
                .limit(MAX_PROFILE_POSTS)
                .map(this::toItem)
                .toList();
    }

    /** 找岛民：岛号精确匹配，或昵称模糊匹配（最多 12 个）。 */
    @Transactional(readOnly = true)
    public List<UserBriefView> search(Long viewerId, String keyword) {
        String query = keyword == null ? "" : keyword.trim();
        if (query.isEmpty()) {
            return List.of();
        }
        List<AppUser> users = new ArrayList<>();
        if (USER_NO_PATTERN.matcher(query).matches()) {
            userRepository.findByUserNoAndDeletedAtIsNull(query.toUpperCase())
                    .ifPresent(users::add);
        } else {
            users.addAll(userRepository
                    .findByNicknameContainingAndDeletedAtIsNull(query, PageRequest.of(0, SEARCH_LIMIT))
                    .getContent());
        }
        return briefs(viewerId, users);
    }

    @Transactional(readOnly = true)
    public List<UserBriefView> following(Long viewerId) {
        List<Long> ids = followRepository.findFollowedIds(viewerId);
        if (ids.isEmpty()) {
            return List.of();
        }
        return briefs(viewerId, userRepository.findAllById(ids));
    }

    @Transactional(readOnly = true)
    public List<UserBriefView> followers(Long viewerId) {
        List<Long> ids = followRepository.findFollowerIds(viewerId);
        if (ids.isEmpty()) {
            return List.of();
        }
        return briefs(viewerId, userRepository.findAllById(ids));
    }

    private List<UserBriefView> briefs(Long viewerId, List<AppUser> users) {
        return users.stream().map(user -> {
            var followState = followService.state(viewerId, user.getId());
            boolean isSelf = viewerId != null && viewerId.equals(user.getId());
            long postCount = postRepository.countByAuthorIdAndStatusAndDeletedAtIsNull(
                    user.getId(), PostStatus.PUBLISHED);
            return new UserBriefView(user.getUserNo(), user.getNickname(), user.getBio(),
                    user.getAvatarUrl(), postCount, followState.followerCount(),
                    followState.followingCount(), followState.following(), isSelf);
        }).toList();
    }

    private ProfilePostItem toItem(CommunityPost post) {
        String raw = post.getPostType().code() == 1
                ? (post.getStageReef() == null ? "" : post.getStageReef())
                : (post.getContent() == null ? "" : post.getContent());
        String text = raw.trim();
        String excerpt = text.length() > EXCERPT_LENGTH
                ? text.substring(0, EXCERPT_LENGTH) + "…" : text;
        return new ProfilePostItem(post.getId(), post.getPostNo(), post.getPostType().code(),
                post.getTitle(), excerpt, post.getQuote(),
                post.getPublishedAt() == null ? null : Times.toOffset(post.getPublishedAt()));
    }

    private AppUser requireUser(String userNo) {
        String no = userNo == null ? "" : userNo.trim();
        return userRepository.findByUserNoAndDeletedAtIsNull(no)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "岛上没有这个人"));
    }
}
