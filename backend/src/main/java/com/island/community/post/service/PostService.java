package com.island.community.post.service;

import com.island.common.api.ApiException;
import com.island.common.api.CursorPage;
import com.island.common.api.ErrorCode;
import com.island.common.support.AnonymousNames;
import com.island.common.support.BusinessNoGenerator;
import com.island.common.support.Times;
import com.island.community.interaction.domain.CommunityInteraction;
import com.island.community.interaction.domain.CommunityInteractionId;
import com.island.community.interaction.domain.InteractionType;
import com.island.community.interaction.repository.CommunityInteractionRepository;
import com.island.community.interaction.repository.InteractionCount;
import com.island.community.notification.domain.NotificationType;
import com.island.community.notification.service.NotificationService;
import com.island.community.post.domain.CommunityPost;
import com.island.community.post.domain.PostSourceType;
import com.island.community.post.domain.PostStatus;
import com.island.community.post.domain.PostType;
import com.island.community.post.dto.InteractionView;
import com.island.community.post.dto.MyPostItem;
import com.island.community.post.dto.PostCreateRequest;
import com.island.community.post.dto.PostCreatedView;
import com.island.community.post.dto.PostDetailView;
import com.island.community.post.dto.PostFeedItem;
import com.island.community.post.repository.CommunityPostRepository;
import com.island.community.relation.repository.UserBlockRepository;
import com.island.community.follow.repository.UserFollowRepository;
import com.island.community.tag.domain.CommunityPostTag;
import com.island.community.tag.domain.CommunityTag;
import com.island.community.tag.dto.TagView;
import com.island.community.tag.repository.CommunityPostTagRepository;
import com.island.community.tag.repository.CommunityTagRepository;
import com.island.user.domain.AppUser;
import com.island.user.service.RegisteredUserGuard;
import com.island.user.repository.AppUserRepository;
import com.island.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class PostService {

    private static final int EXCERPT_LENGTH = 60;
    /** 拉黑名单为空时也要占位，避免 JPQL 生成非法的 not in ()。 */
    private static final Long EMPTY_BLOCK_SENTINEL = -1L;
    /** 游客内容不暴露个体身份，统一显示为同一位游客。 */
    private static final String GUEST_AUTHOR_ALIAS = "岛上的一位游客";
    private static final String GUEST_POST_LIMIT_MESSAGE = "游客只能写一篇，登录后可以继续写";

    private final CommunityPostRepository postRepository;
    private final CommunityTagRepository tagRepository;
    private final CommunityPostTagRepository postTagRepository;
    private final CommunityInteractionRepository interactionRepository;
    private final UserBlockRepository blockRepository;
    private final UserFollowRepository followRepository;
    private final UserService userService;
    private final AppUserRepository userRepository;
    private final PostReviewService reviewService;
    private final NotificationService notificationService;
    private final RegisteredUserGuard registeredUserGuard;
    private final BusinessNoGenerator noGenerator;

    @Transactional
    public PostCreatedView create(Long userId, PostCreateRequest request) {
        PostType postType = parsePostType(request.postType());
        String clientUuid = blankToNull(request.clientUuid());
        if (clientUuid != null) {
            CommunityPost existing = postRepository
                    .findByAuthorIdAndClientUuidAndDeletedAtIsNull(userId, clientUuid)
                    .orElse(null);
            if (existing != null) {
                return createdView(existing);
            }
        }
        List<Long> tagIds = normalizeTagIds(request.tagIds());
        boolean registered = registeredUserGuard.isRegistered(userId);
        // 游客限一篇；放在 clientUuid 幂等判断之后，重试同一请求仍返回原内容而不是报错。
        if (!registered && postRepository.countByAuthorIdAndDeletedAtIsNull(userId) >= 1) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, GUEST_POST_LIMIT_MESSAGE);
        }
        AppUser author = userService.requireActiveUser(userId);

        CommunityPost post = new CommunityPost(noGenerator.temporary(), userId, postType,
                PostSourceType.USER);
        post.setClientUuid(clientUuid);
        applyContent(post, postType, request);
        post.setAuthorAlias(registered ? author.getNickname() : GUEST_AUTHOR_ALIAS);
        post.setAnonymous(registered
                ? (request.isAnonymous() == null || request.isAnonymous())
                : true);
        // 先落库拿自增 id，再用正式编号回填，避免 max(id)+1 的并发重号窗口。
        postRepository.saveAndFlush(post);
        post.setPostNo(noGenerator.format("ISL-P-", post.getId()));

        for (Long tagId : tagIds) {
            postTagRepository.save(new CommunityPostTag(post.getId(), tagId));
        }
        if (Boolean.TRUE.equals(request.submit())) {
            reviewService.review(post, auditText(post, postType));
        }
        return createdView(post);
    }

    @Transactional
    public PostCreatedView submit(Long userId, Long postId) {
        CommunityPost post = postRepository.findByIdAndDeletedAtIsNull(postId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "内容不存在"));
        if (!userId.equals(post.getAuthorId())) {
            throw new ApiException(ErrorCode.FORBIDDEN, "只能提交自己的内容");
        }
        if (post.getStatus() == PostStatus.PUBLISHED) {
            throw new ApiException(ErrorCode.CONFLICT, "内容已发布");
        }
        reviewService.review(post, auditText(post, post.getPostType()));
        return createdView(post);
    }

    @Transactional
    public PostCreatedView update(Long userId, Long postId, PostCreateRequest request) {
        CommunityPost post = postRepository.findByIdAndDeletedAtIsNull(postId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "内容不存在"));
        if (!userId.equals(post.getAuthorId())) {
            throw new ApiException(ErrorCode.FORBIDDEN, "只能修改自己的内容");
        }
        if (post.getStatus() != PostStatus.DRAFT && post.getStatus() != PostStatus.REJECTED) {
            throw new ApiException(ErrorCode.CONFLICT, "只有草稿或被驳回的内容可以修改");
        }
        PostType postType = parsePostType(request.postType());
        if (postType != post.getPostType()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "内容类型不可修改");
        }
        applyUpdateContent(post, postType, request);
        List<Long> tagIds = normalizeTagIds(request.tagIds());
        postTagRepository.deleteByPostId(postId);
        for (Long tagId : tagIds) {
            postTagRepository.save(new CommunityPostTag(postId, tagId));
        }
        // 改完回到草稿：审核结论与发布时间都要清掉，重新提交后再产生。
        post.setStatus(PostStatus.DRAFT);
        post.setReviewNote(null);
        post.setReviewedBy(null);
        post.setReviewedAt(null);
        post.setPublishedAt(null);
        return createdView(post);
    }

    @Transactional
    public void delete(Long userId, Long postId) {
        CommunityPost post = postRepository.findByIdAndDeletedAtIsNull(postId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "内容不存在"));
        if (!userId.equals(post.getAuthorId())) {
            throw new ApiException(ErrorCode.FORBIDDEN, "只能下架自己的内容");
        }
        post.setDeletedAt(Times.now());
    }

    @Transactional(readOnly = true)
    public CursorPage<PostFeedItem> feed(Long userId, Long cursor, int limit, Long tagId) {
        int size = clampLimit(limit);
        List<Long> excludedAuthorIds = userId == null ? List.of(EMPTY_BLOCK_SENTINEL)
                : excludedAuthorIds(userId);
        Slice<CommunityPost> slice = postRepository.findPublishedFeed(PostStatus.PUBLISHED, tagId,
                excludedAuthorIds, cursor, PageRequest.of(0, size));
        return feedPage(slice);
    }

    /** 关注动态：只看我关注的人已发布的内容；没有关注任何人时返回空页。 */
    @Transactional(readOnly = true)
    public CursorPage<PostFeedItem> followingFeed(Long userId, Long cursor, int limit) {
        registeredUserGuard.requireRegistered(userId, "登录后才能看关注动态");
        int size = clampLimit(limit);
        List<Long> authorIds = followRepository.findFollowedIds(userId);
        if (authorIds.isEmpty()) {
            return CursorPage.of(List.of(), null, false);
        }
        Slice<CommunityPost> slice = postRepository.findFollowingFeed(PostStatus.PUBLISHED,
                authorIds, cursor, PageRequest.of(0, size));
        return feedPage(slice);
    }

    @Transactional(readOnly = true)
    public CursorPage<PostFeedItem> collected(Long userId, Long cursor, int limit) {
        int size = clampLimit(limit);
        java.time.LocalDateTime cursorTime = null;
        Long cursorPostId = null;
        if (cursor != null) {
            cursorPostId = cursor;
            cursorTime = interactionRepository
                    .findById(new CommunityInteractionId(cursor, userId, (byte) InteractionType.KEEP.code()))
                    .map(CommunityInteraction::getCreatedAt)
                    .orElse(null);
            if (cursorTime == null) {
                // 收藏记录已被取消，游标失效，退回第一页。
                cursorPostId = null;
            }
        }
        Slice<CommunityInteraction> slice = interactionRepository.findCollectedPage(userId,
                (byte) InteractionType.KEEP.code(), cursorTime, cursorPostId, PageRequest.of(0, size));
        List<CommunityInteraction> rows = slice.getContent();
        List<Long> postIds = rows.stream().map(row -> row.getId().getPostId()).toList();
        List<CommunityPost> posts = publishedInOrder(postIds);
        List<PostFeedItem> items = toFeedItems(posts);
        Long nextCursor = slice.hasNext() && !rows.isEmpty()
                ? rows.get(rows.size() - 1).getId().getPostId() : null;
        return CursorPage.of(items, nextCursor, slice.hasNext());
    }

    @Transactional(readOnly = true)
    public CursorPage<PostFeedItem> search(String q, Long cursor, int limit) {
        String keyword = q == null ? "" : q.trim();
        if (keyword.isEmpty()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "q 不能为空");
        }
        int size = clampLimit(limit);
        String pattern = "%" + keyword.toLowerCase(java.util.Locale.ROOT) + "%";
        Slice<CommunityPost> slice = postRepository.searchPublished(PostStatus.PUBLISHED, pattern,
                cursor, PageRequest.of(0, size));
        return feedPage(slice);
    }

    @Transactional(readOnly = true)
    public CursorPage<MyPostItem> mine(Long userId, Long cursor, int limit) {
        int size = clampLimit(limit);
        Slice<CommunityPost> slice = postRepository.findMine(userId, cursor, PageRequest.of(0, size));
        List<CommunityPost> posts = slice.getContent();
        List<Long> ids = postIds(posts);
        Map<Long, List<TagView>> tags = tagsByPost(ids);
        Map<Long, Counts> counts = countsByPost(ids);
        List<MyPostItem> items = posts.stream().map(post -> {
            List<TagView> postTags = tags.getOrDefault(post.getId(), List.of());
            Counts postCounts = counts.getOrDefault(post.getId(), new Counts(0, 0));
            return new MyPostItem(post.getId(), post.getPostNo(), post.getPostType().code(),
                    post.getTitle(), excerpt(post), post.getQuote(), post.getStatus().code(),
                    Boolean.TRUE.equals(post.getAnonymous()), postTags,
                    postCounts.wave(), postCounts.fire(), Times.toOffset(post.getPublishedAt()),
                    post.getReviewNote(), Times.toOffset(post.getUpdatedAt()));
        }).toList();
        Long nextCursor = slice.hasNext() && !posts.isEmpty() ? lastId(posts) : null;
        return CursorPage.of(items, nextCursor, slice.hasNext());
    }

    @Transactional(readOnly = true)
    public PostDetailView detail(Long userId, Long postId) {
        CommunityPost post = postRepository.findByIdAndDeletedAtIsNull(postId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "内容不存在"));
        Long authorId = post.getAuthorId();
        if (userId != null && authorId != null && !userId.equals(authorId)
                && blockRepository.isBlockedEitherDirection(userId, authorId)) {
            throw new ApiException(ErrorCode.FORBIDDEN, "无权限");
        }
        boolean owner = userId != null && userId.equals(authorId);
        if (post.getStatus() != PostStatus.PUBLISHED && !owner) {
            throw new ApiException(ErrorCode.NOT_FOUND, "内容不存在");
        }
        List<Long> singlePostIds = postIds(List.of(post));
        List<TagView> tags = tagsByPost(singlePostIds)
                .getOrDefault(post.getId(), List.of());
        Counts counts = countsByPost(singlePostIds)
                .getOrDefault(post.getId(), new Counts(0, 0));
        List<Integer> myInteractions = userId == null ? List.of()
                : interactionRepository.findByPostAndUser(post.getId(), userId).stream()
                        .map(interaction -> interaction.getInteractionType().code())
                        .sorted()
                        .toList();
        String detailAvatar = post.getAuthorId() == null ? null
                : userRepository.findById(post.getAuthorId())
                        .map(com.island.user.domain.AppUser::getAvatarUrl).orElse(null);
        return new PostDetailView(post.getId(), post.getPostNo(), post.getPostType().code(),
                post.getTitle(), excerpt(post), post.getQuote(), displayAuthorAlias(post),
                Boolean.TRUE.equals(post.getAnonymous()) ? null : detailAvatar,
                Boolean.TRUE.equals(post.getAnonymous()), tags, counts.wave(), counts.fire(),
                Times.toOffset(post.getPublishedAt()), post.getStageReef(), post.getStageAnchor(),
                post.getStageCoast(), post.getContent(), myInteractions,
                userId != null && userId.equals(post.getAuthorId()));
    }

    @Transactional
    public InteractionView interact(Long userId, Long postId, int typeCode, boolean active) {
        InteractionType type = parseInteractionType(typeCode);
        if (active && type == InteractionType.KEEP) {
            registeredUserGuard.requireRegistered(userId, "登录后才能收进木匣");
        }
        CommunityPost post = postRepository.findByIdAndDeletedAtIsNull(postId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "内容不存在"));
        if (post.getStatus() != PostStatus.PUBLISHED) {
            throw new ApiException(ErrorCode.NOT_FOUND, "内容不存在");
        }
        if (userId.equals(post.getAuthorId())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "不能对自己的内容互动");
        }
        if (post.getAuthorId() != null
                && blockRepository.isBlockedEitherDirection(userId, post.getAuthorId())) {
            throw new ApiException(ErrorCode.FORBIDDEN, "无权限");
        }
        CommunityInteractionId id = new CommunityInteractionId(postId, userId, (byte) type.code());
        boolean created = false;
        if (active) {
            if (!interactionRepository.existsById(id)) {
                interactionRepository.save(new CommunityInteraction(postId, userId, type));
                created = true;
            }
        } else {
            interactionRepository.deleteOne(postId, userId, type);
        }
        if (created) {
            notificationService.onInteraction(userId, post, notificationType(type));
        }
        long count = interactionRepository.countByPostAndType(postId, type);
        return new InteractionView(type.code(), count, active);
    }

    private void applyContent(CommunityPost post, PostType postType, PostCreateRequest request) {
        if (postType == PostType.STORY) {
            requireText(request.title(), "title");
            requireText(request.stageReef(), "stageReef");
            requireText(request.stageAnchor(), "stageAnchor");
            requireText(request.stageCoast(), "stageCoast");
            post.setTitle(request.title().trim());
            post.setStageReef(request.stageReef());
            post.setStageAnchor(request.stageAnchor());
            post.setStageCoast(request.stageCoast());
        } else {
            requireText(request.content(), "content");
            post.setContent(request.content());
            post.setTitle(blankToNull(request.title()));
        }
        post.setQuote(blankToNull(request.quote()));
        post.setAnonymous(request.isAnonymous() == null || request.isAnonymous());
    }

    private void applyUpdateContent(CommunityPost post, PostType postType, PostCreateRequest request) {
        if (postType == PostType.STORY) {
            requireText(request.title(), "title");
            requireText(request.stageReef(), "stageReef");
            requireText(request.stageAnchor(), "stageAnchor");
            requireText(request.stageCoast(), "stageCoast");
            post.setTitle(request.title().trim());
            post.setStageReef(request.stageReef());
            post.setStageAnchor(request.stageAnchor());
            post.setStageCoast(request.stageCoast());
            post.setContent(null);
        } else {
            requireText(request.content(), "content");
            post.setContent(request.content());
            post.setTitle(blankToNull(request.title()));
            post.setStageReef(null);
            post.setStageAnchor(null);
            post.setStageCoast(null);
        }
        post.setQuote(blankToNull(request.quote()));
        if (request.isAnonymous() != null) {
            post.setAnonymous(request.isAnonymous());
        }
    }

    private List<Long> normalizeTagIds(List<Long> rawTagIds) {
        if (rawTagIds == null || rawTagIds.isEmpty()) {
            return List.of();
        }
        Set<Long> distinct = new LinkedHashSet<>(rawTagIds);
        distinct.remove(null);
        List<CommunityTag> tags = tagRepository.findAllByIdIn(distinct);
        if (tags.size() != distinct.size()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "标签不存在");
        }
        return new ArrayList<>(distinct);
    }

    private Map<Long, List<TagView>> tagsByPost(List<Long> postIds) {
        if (postIds.isEmpty()) {
            return Map.of();
        }
        List<CommunityPostTag> links = postTagRepository.findByPostIds(postIds);
        Set<Long> tagIds = new LinkedHashSet<>();
        links.forEach(link -> tagIds.add(link.getId().getTagId()));
        Map<Long, TagView> tagViews = new HashMap<>();
        tagRepository.findAllByIdIn(tagIds).forEach(tag -> tagViews.put(tag.getId(), TagView.from(tag)));
        Map<Long, List<TagView>> result = new HashMap<>();
        for (CommunityPostTag link : links) {
            TagView view = tagViews.get(link.getId().getTagId());
            if (view != null) {
                result.computeIfAbsent(link.getId().getPostId(), key -> new ArrayList<>()).add(view);
            }
        }
        result.values().forEach(list -> list.sort(Comparator.comparing(TagView::id)));
        return result;
    }

    private CursorPage<PostFeedItem> feedPage(Slice<CommunityPost> slice) {
        List<CommunityPost> posts = slice.getContent();
        List<PostFeedItem> items = toFeedItems(posts);
        Long nextCursor = slice.hasNext() && !posts.isEmpty() ? lastId(posts) : null;
        return CursorPage.of(items, nextCursor, slice.hasNext());
    }

    private List<PostFeedItem> toFeedItems(List<CommunityPost> posts) {
        List<Long> ids = postIds(posts);
        Map<Long, List<TagView>> tags = tagsByPost(ids);
        Map<Long, Counts> counts = countsByPost(ids);
        Map<Long, String> avatars = authorAvatars(posts);
        return posts.stream()
                .map(post -> toFeedItem(post, tags.getOrDefault(post.getId(), List.of()),
                        counts.getOrDefault(post.getId(), new Counts(0, 0)),
                        post.getAuthorId() == null ? null : avatars.get(post.getAuthorId())))
                .toList();
    }

    private Map<Long, String> authorAvatars(List<CommunityPost> posts) {
        java.util.Set<Long> ids = new java.util.LinkedHashSet<>();
        posts.forEach(post -> {
            if (post.getAuthorId() != null) ids.add(post.getAuthorId());
        });
        if (ids.isEmpty()) return new HashMap<>();
        Map<Long, String> result = new HashMap<>();
        userRepository.findAllById(ids).forEach(user -> result.put(user.getId(), user.getAvatarUrl()));
        return result;
    }

    private List<CommunityPost> publishedInOrder(List<Long> postIds) {
        if (postIds.isEmpty()) {
            return List.of();
        }
        Map<Long, CommunityPost> byId = new HashMap<>();
        postRepository.findAllById(postIds).stream()
                .filter(post -> post.getStatus() == PostStatus.PUBLISHED && !post.isDeleted())
                .forEach(post -> byId.put(post.getId(), post));
        List<CommunityPost> ordered = new ArrayList<>();
        for (Long postId : postIds) {
            CommunityPost post = byId.get(postId);
            if (post != null) {
                ordered.add(post);
            }
        }
        return ordered;
    }

    private PostFeedItem toFeedItem(CommunityPost post, List<TagView> tags, Counts counts,
                                    String authorAvatarUrl) {
        return new PostFeedItem(post.getId(), post.getPostNo(), post.getPostType().code(),
                post.getTitle(), excerpt(post), post.getQuote(), displayAuthorAlias(post),
                Boolean.TRUE.equals(post.getAnonymous()) ? null : authorAvatarUrl,
                Boolean.TRUE.equals(post.getAnonymous()), tags, counts.wave(), counts.fire(),
                Times.toOffset(post.getPublishedAt()));
    }

    /**
     * 匿名内容对外只给统一别名；游客内容沿用「岛上的一位游客」，同样不泄漏昵称。
     */
    private String displayAuthorAlias(CommunityPost post) {
        if (!Boolean.TRUE.equals(post.getAnonymous())) {
            return post.getAuthorAlias();
        }
        if (GUEST_AUTHOR_ALIAS.equals(post.getAuthorAlias())) {
            return GUEST_AUTHOR_ALIAS;
        }
        return AnonymousNames.ANONYMOUS_AUTHOR_ALIAS;
    }

    /**
     * 一次 group by 取回整页互动数，替代每篇 2 次 count。
     */
    private Map<Long, Counts> countsByPost(List<Long> postIds) {
        if (postIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, long[]> aggregates = new HashMap<>();
        for (InteractionCount row : interactionRepository.countByPostIds(postIds)) {
            long[] pair = aggregates.computeIfAbsent(row.postId(), key -> new long[2]);
            int typeCode = Byte.toUnsignedInt(row.interactionType());
            if (typeCode == InteractionType.WAVE.code()) {
                pair[0] = row.total();
            } else if (typeCode == InteractionType.ADD_FIRE.code()) {
                pair[1] = row.total();
            }
        }
        Map<Long, Counts> result = new HashMap<>();
        aggregates.forEach((postId, pair) -> result.put(postId, new Counts(pair[0], pair[1])));
        return result;
    }

    private List<Long> excludedAuthorIds(Long userId) {
        Set<Long> excluded = new LinkedHashSet<>();
        for (var block : blockRepository.findAllInvolving(userId)) {
            Long blockerId = block.getId().getBlockerId();
            Long blockedId = block.getId().getBlockedId();
            excluded.add(blockerId.equals(userId) ? blockedId : blockerId);
        }
        excluded.add(EMPTY_BLOCK_SENTINEL);
        return new ArrayList<>(excluded);
    }

    private NotificationType notificationType(InteractionType type) {
        return switch (type) {
            case WAVE -> NotificationType.WAVE;
            case ADD_FIRE -> NotificationType.FIRE;
            case KEEP -> NotificationType.COLLECT;
        };
    }

    private String excerpt(CommunityPost post) {
        String source = post.getPostType() == PostType.STORY ? post.getStageReef() : post.getContent();
        if (source == null) {
            return null;
        }
        String flat = source.replaceAll("\\s+", " ").trim();
        return flat.length() <= EXCERPT_LENGTH ? flat : flat.substring(0, EXCERPT_LENGTH) + "…";
    }

    private String auditText(CommunityPost post, PostType postType) {
        if (postType == PostType.DRIFT_BOTTLE) {
            return nullToEmpty(post.getContent());
        }
        return nullToEmpty(post.getTitle()) + "\n" + nullToEmpty(post.getStageReef()) + "\n"
                + nullToEmpty(post.getStageAnchor()) + "\n" + nullToEmpty(post.getStageCoast());
    }

    private PostCreatedView createdView(CommunityPost post) {
        return new PostCreatedView(post.getId(), post.getStatus().code(), post.getPostNo());
    }

    private List<Long> postIds(List<CommunityPost> posts) {
        return posts.stream().map(CommunityPost::getId).toList();
    }

    private Long lastId(List<CommunityPost> posts) {
        return posts.get(posts.size() - 1).getId();
    }

    private int clampLimit(int limit) {
        return Math.max(1, Math.min(limit, 50));
    }

    private PostType parsePostType(Integer code) {
        try {
            return PostType.fromCode(code);
        } catch (RuntimeException e) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "postType 取 1 或 2");
        }
    }

    private InteractionType parseInteractionType(int code) {
        try {
            return InteractionType.fromCode(code);
        } catch (RuntimeException e) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "互动类型取 1、2 或 3");
        }
    }

    private void requireText(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, field + " 不能为空");
        }
    }

    private String nullToEmpty(String value) {
        return value == null ? "" : value;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private record Counts(long wave, long fire) {
    }
}
