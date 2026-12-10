package com.island.community.comment.service;

import com.island.common.api.ApiException;
import com.island.common.api.CursorPage;
import com.island.common.api.ErrorCode;
import com.island.common.support.Times;
import com.island.community.comment.domain.CommentStatus;
import com.island.community.comment.domain.PostComment;
import com.island.community.comment.dto.CommentCreateRequest;
import com.island.community.comment.dto.CommentCreatedView;
import com.island.community.comment.dto.PostCommentItem;
import com.island.community.comment.repository.PostCommentRepository;
import com.island.community.post.domain.CommunityPost;
import com.island.community.post.domain.PostStatus;
import com.island.community.post.repository.CommunityPostRepository;
import com.island.safety.dto.SafetyMatch;
import com.island.safety.service.SafetyRuleService;
import com.island.user.domain.AppUser;
import com.island.user.repository.AppUserRepository;
import com.island.user.service.RegisteredUserGuard;
import com.island.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PostCommentService {

    private static final int MAX_CONTENT_LENGTH = 300;

    private final PostCommentRepository commentRepository;
    private final CommunityPostRepository postRepository;
    private final AppUserRepository userRepository;
    private final UserService userService;
    private final SafetyRuleService safetyRuleService;
    private final RegisteredUserGuard registeredUserGuard;

    /**
     * 不加事务：client_uuid 幂等兜底与「失败也要返回原留言」都依赖每次写入独立提交。
     * parentId 允许回复某一条留言；仍保持一层平铺，列表里显示「回复 @昵称」。
     */
    public CommentCreatedView create(Long userId, Long postId, CommentCreateRequest request) {
        registeredUserGuard.requireRegistered(userId, "登录后才能留言");
        requirePublishedPost(postId);
        String content = request.content() == null ? "" : request.content().trim();
        if (content.isEmpty()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "留言不能为空");
        }
        if (content.length() > MAX_CONTENT_LENGTH) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "留言最多 300 个字符");
        }
        SafetyMatch match = safetyRuleService.match(content);
        if (match != null && match.riskLevel() >= 3) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "留言包含不适合发布的内容");
        }
        Long parentId = null;
        if (request.parentId() != null) {
            PostComment parent = commentRepository.findByIdAndPostId(request.parentId(), postId)
                    .filter(comment -> comment.getStatus() == CommentStatus.NORMAL)
                    .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "要回复的留言不在了"));
            parentId = parent.getId();
        }
        String clientUuid = normalizeClientUuid(request.clientUuid());
        AppUser user = userService.requireActiveUser(userId);
        PostComment existing = commentRepository.findByUserIdAndClientUuid(userId, clientUuid).orElse(null);
        if (existing != null) {
            return createdView(existing, user);
        }
        try {
            PostComment saved = commentRepository.save(
                    new PostComment(postId, parentId, userId, clientUuid, content));
            return createdView(saved, user);
        } catch (DataIntegrityViolationException e) {
            PostComment duplicate = commentRepository.findByUserIdAndClientUuid(userId, clientUuid)
                    .orElseThrow(() -> new ApiException(ErrorCode.CONFLICT, "留言提交失败，请重试"));
            return createdView(duplicate, user);
        }
    }

    @Transactional(readOnly = true)
    public CursorPage<PostCommentItem> list(Long userId, Long postId, Long cursor, int limit) {
        requirePublishedPost(postId);
        int size = Math.max(1, Math.min(limit, 50));
        Slice<PostComment> slice = commentRepository.findPage(postId, CommentStatus.NORMAL,
                cursor, PageRequest.of(0, size));
        List<PostComment> rows = slice.getContent();
        Map<Long, PostComment> parents = parents(rows);
        Map<Long, AppUser> authors = authors(rows, parents);
        List<PostCommentItem> items = rows.stream()
                .map(comment -> {
                    PostComment parent = comment.getParentId() == null
                            ? null : parents.get(comment.getParentId());
                    AppUser author = authors.get(comment.getUserId());
                    return new PostCommentItem(comment.getId(), comment.getContent(),
                            author == null ? null : author.getNickname(),
                            author == null ? null : author.getAvatarUrl(),
                            userId.equals(comment.getUserId()), comment.getParentId(),
                            parent == null ? null : aliasOf(authors, parent.getUserId()),
                            Times.toOffset(comment.getCreatedAt()));
                })
                .toList();
        Long nextCursor = slice.hasNext() && !rows.isEmpty() ? rows.get(rows.size() - 1).getId() : null;
        return CursorPage.of(items, nextCursor, slice.hasNext());
    }

    @Transactional
    public void delete(Long userId, Long postId, Long commentId) {
        PostComment comment = commentRepository.findByIdAndPostId(commentId, postId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "留言不存在"));
        if (!userId.equals(comment.getUserId())) {
            throw new ApiException(ErrorCode.FORBIDDEN, "只能删除自己的留言");
        }
        comment.hide();
    }

    private void requirePublishedPost(Long postId) {
        CommunityPost post = postRepository.findByIdAndDeletedAtIsNull(postId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "内容不存在"));
        if (post.getStatus() != PostStatus.PUBLISHED) {
            throw new ApiException(ErrorCode.NOT_FOUND, "内容不存在");
        }
    }

    private CommentCreatedView createdView(PostComment comment, AppUser user) {
        return new CommentCreatedView(comment.getId(), comment.getContent(), user.getNickname(),
                user.getAvatarUrl(), comment.getParentId(),
                Times.toOffset(comment.getCreatedAt()));
    }

    private String aliasOf(Map<Long, AppUser> authors, Long userId) {
        AppUser user = authors.get(userId);
        return user == null ? null : user.getNickname();
    }

    private Map<Long, PostComment> parents(List<PostComment> rows) {
        Set<Long> parentIds = new LinkedHashSet<>();
        rows.forEach(comment -> {
            if (comment.getParentId() != null) parentIds.add(comment.getParentId());
        });
        if (parentIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, PostComment> result = new HashMap<>();
        commentRepository.findAllById(parentIds)
                .forEach(parent -> result.put(parent.getId(), parent));
        return result;
    }

    private Map<Long, AppUser> authors(List<PostComment> rows, Map<Long, PostComment> parents) {
        Set<Long> userIds = new LinkedHashSet<>();
        rows.forEach(comment -> userIds.add(comment.getUserId()));
        parents.values().forEach(parent -> userIds.add(parent.getUserId()));
        if (userIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, AppUser> result = new HashMap<>();
        userRepository.findAllById(userIds).forEach(user -> result.put(user.getId(), user));
        return result;
    }

    private String normalizeClientUuid(String value) {
        return value == null || value.isBlank() ? UUID.randomUUID().toString() : value.trim();
    }
}
