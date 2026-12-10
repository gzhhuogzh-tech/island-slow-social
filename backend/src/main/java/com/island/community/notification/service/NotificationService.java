package com.island.community.notification.service;

import com.island.common.api.ApiException;
import com.island.common.api.CursorPage;
import com.island.common.api.ErrorCode;
import com.island.common.support.AnonymousNames;
import com.island.common.support.Times;
import com.island.community.notification.domain.Notification;
import com.island.community.notification.domain.NotificationType;
import com.island.community.notification.dto.NotificationItem;
import com.island.community.notification.dto.UnreadCountView;
import com.island.community.notification.repository.NotificationRepository;
import com.island.community.post.domain.CommunityPost;
import com.island.community.post.domain.PostStatus;
import com.island.community.post.domain.PostType;
import com.island.community.post.repository.CommunityPostRepository;
import com.island.user.domain.AppUser;
import com.island.user.repository.AppUserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);
    private static final int TITLE_SNAPSHOT_LENGTH = 128;

    private final NotificationRepository notificationRepository;
    private final NotificationWriter notificationWriter;
    private final AppUserRepository userRepository;
    private final CommunityPostRepository postRepository;

    @Transactional(readOnly = true)
    public CursorPage<NotificationItem> list(Long userId, Long cursor, int limit) {
        int size = Math.max(1, Math.min(limit, 50));
        Slice<Notification> slice = notificationRepository.findPage(userId, cursor, PageRequest.of(0, size));
        List<Notification> rows = slice.getContent();
        Map<Long, AppUser> actors = actors(rows);
        Map<Long, CommunityPost> posts = relatedPosts(rows);
        List<NotificationItem> items = rows.stream().map(row -> {
            CommunityPost post = row.getPostId() == null ? null : posts.get(row.getPostId());
            String postTitle = post == null ? null : post.getTitle();
            AppUser actor = row.getActorId() == null ? null : actors.get(row.getActorId());
            String actorAlias = actor == null ? null : alias(actor);
            String actorAvatarUrl = actor == null ? null : actor.getAvatarUrl();
            if (actorAlias != null && post != null && Boolean.TRUE.equals(post.getAnonymous())) {
                // 匿名内容相关的通知也只给统一别名，不让任何真实昵称/头像从通知里漏出去。
                actorAlias = AnonymousNames.ANONYMOUS_AUTHOR_ALIAS;
                actorAvatarUrl = null;
            }
            return new NotificationItem(row.getId(), row.getTypeCode().code(), actorAlias,
                    actorAvatarUrl, row.getPostId(),
                    postTitle == null || postTitle.isBlank() ? row.getTitleSnapshot() : postTitle,
                    Boolean.TRUE.equals(row.getReadFlag()),
                    Times.toOffset(row.getCreatedAt()));
        }).toList();
        Long nextCursor = slice.hasNext() && !rows.isEmpty() ? rows.get(rows.size() - 1).getId() : null;
        return CursorPage.of(items, nextCursor, slice.hasNext());
    }

    @Transactional(readOnly = true)
    public UnreadCountView unreadCount(Long userId) {
        return new UnreadCountView(notificationRepository.countUnread(userId));
    }

    @Transactional
    public void markRead(Long userId, Long id) {
        int updated = notificationRepository.markRead(id, userId);
        if (updated == 0 && !notificationRepository.existsByIdAndUserId(id, userId)) {
            throw new ApiException(ErrorCode.NOT_FOUND, "通知不存在");
        }
    }

    @Transactional
    public void markAllRead(Long userId) {
        notificationRepository.markAllRead(userId);
    }

    /**
     * 互动通知：主事务提交后再写，写失败不回滚互动。
     */
    public void onInteraction(Long actorId, CommunityPost post, NotificationType type) {
        Long recipientId = post.getAuthorId();
        if (recipientId == null || recipientId.equals(actorId)) {
            return;
        }
        NotificationCommand command = new NotificationCommand(recipientId, type, actorId,
                post.getId(), titleSnapshot(post));
        afterCommit(() -> notificationWriter.write(command));
    }

    /**
     * 审核通知：发布写 review_pass，待审/驳回写 review_reject，标题用审核结果快照。
     */
    public void onReview(CommunityPost post) {
        Long recipientId = post.getAuthorId();
        if (recipientId == null) {
            return;
        }
        NotificationType type = post.getStatus() == PostStatus.PUBLISHED
                ? NotificationType.REVIEW_PASS : NotificationType.REVIEW_REJECT;
        NotificationCommand command = new NotificationCommand(recipientId, type, null,
                post.getId(), titleSnapshot(post));
        afterCommit(() -> notificationWriter.write(command));
    }

    private void afterCommit(Runnable action) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            runSafely(action);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                runSafely(action);
            }
        });
    }

    private void runSafely(Runnable action) {
        try {
            action.run();
        } catch (Exception e) {
            log.warn("通知写入失败，已忽略", e);
        }
    }

    private Map<Long, AppUser> actors(List<Notification> rows) {
        Set<Long> actorIds = new LinkedHashSet<>();
        rows.forEach(row -> {
            if (row.getActorId() != null) {
                actorIds.add(row.getActorId());
            }
        });
        if (actorIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, AppUser> result = new HashMap<>();
        userRepository.findAllById(actorIds).forEach(user -> result.put(user.getId(), user));
        return result;
    }

    private String alias(AppUser user) {
        return user.getNickname();
    }

    private Map<Long, CommunityPost> relatedPosts(List<Notification> rows) {
        List<Long> postIds = new ArrayList<>();
        rows.forEach(row -> {
            if (row.getPostId() != null) {
                postIds.add(row.getPostId());
            }
        });
        if (postIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, CommunityPost> result = new HashMap<>();
        postRepository.findAllById(postIds).forEach(post -> result.put(post.getId(), post));
        return result;
    }

    private String titleSnapshot(CommunityPost post) {
        String title = post.getTitle();
        if (title != null && !title.isBlank()) {
            return title;
        }
        String source = post.getPostType() == PostType.STORY ? post.getStageReef() : post.getContent();
        if (source == null) {
            return null;
        }
        String flat = source.replaceAll("\\s+", " ").trim();
        if (flat.isEmpty()) {
            return null;
        }
        return flat.length() <= TITLE_SNAPSHOT_LENGTH ? flat : flat.substring(0, TITLE_SNAPSHOT_LENGTH);
    }
}
