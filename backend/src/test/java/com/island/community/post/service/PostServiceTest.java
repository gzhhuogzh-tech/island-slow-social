package com.island.community.post.service;

import com.island.common.api.ApiException;
import com.island.common.api.CursorPage;
import com.island.common.api.ErrorCode;
import com.island.community.interaction.repository.CommunityInteractionRepository;
import com.island.community.notification.service.NotificationService;
import com.island.community.post.domain.CommunityPost;
import com.island.community.post.domain.PostSourceType;
import com.island.community.post.domain.PostStatus;
import com.island.community.post.domain.PostType;
import com.island.community.post.dto.PostFeedItem;
import com.island.community.post.repository.CommunityPostRepository;
import com.island.community.relation.domain.UserBlock;
import com.island.community.relation.repository.UserBlockRepository;
import com.island.community.tag.repository.CommunityPostTagRepository;
import com.island.community.tag.repository.CommunityTagRepository;
import com.island.user.repository.AppUserRepository;
import com.island.user.service.RegisteredUserGuard;
import com.island.user.service.UserService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.SliceImpl;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PostServiceTest {

    @Mock
    private CommunityPostRepository postRepository;
    @Mock
    private CommunityTagRepository tagRepository;
    @Mock
    private CommunityPostTagRepository postTagRepository;
    @Mock
    private CommunityInteractionRepository interactionRepository;
    @Mock
    private UserBlockRepository blockRepository;
    @Mock
    private UserService userService;
    @Mock
    private AppUserRepository userRepository;
    @Mock
    private PostReviewService reviewService;
    @Mock
    private NotificationService notificationService;
    @Mock
    private RegisteredUserGuard registeredUserGuard;
    @Mock
    private com.island.common.support.BusinessNoGenerator noGenerator;

    @InjectMocks
    private PostService postService;

    @Test
    void feedMasksLegacyAnonymousNickname() {
        CommunityPost post = publishedPost(2L, "真实昵称");
        post.setAnonymous(true);
        stubEmptyFeed(post);

        CursorPage<PostFeedItem> page = postService.feed(7L, null, 10, null);

        assertEquals("匿名岛民", page.items().get(0).authorAlias());
    }

    @Test
    void feedKeepsPublicNicknameForNonAnonymousPost() {
        CommunityPost post = publishedPost(2L, "海边的人");
        post.setAnonymous(false);
        stubEmptyFeed(post);

        CursorPage<PostFeedItem> page = postService.feed(7L, null, 10, null);

        assertEquals("海边的人", page.items().get(0).authorAlias());
    }

    @Test
    void authorCannotInteractWithOwnPost() {
        CommunityPost post = publishedPost(2L, "作者");
        when(postRepository.findByIdAndDeletedAtIsNull(9L)).thenReturn(java.util.Optional.of(post));

        ApiException error = assertThrows(ApiException.class,
                () -> postService.interact(2L, 9L, 1, true));

        assertEquals(ErrorCode.VALIDATION_FAILED, error.errorCode());
        verify(interactionRepository, never()).save(any());
    }

    @Test
    void blockedUserCannotInteract() {
        CommunityPost post = publishedPost(2L, "作者");
        when(postRepository.findByIdAndDeletedAtIsNull(9L)).thenReturn(java.util.Optional.of(post));
        when(blockRepository.isBlockedEitherDirection(7L, 2L)).thenReturn(true);

        ApiException error = assertThrows(ApiException.class,
                () -> postService.interact(7L, 9L, 1, true));

        assertEquals(ErrorCode.FORBIDDEN, error.errorCode());
    }

    @Test
    void repeatedClientUuidReturnsExistingPostWithoutInserting() {
        CommunityPost existing = publishedPost(2L, "作者");
        existing.setPostNo("ISL-P-000123");
        when(postRepository.findByAuthorIdAndClientUuidAndDeletedAtIsNull(2L, "same-request"))
                .thenReturn(java.util.Optional.of(existing));

        var result = postService.create(2L, new com.island.community.post.dto.PostCreateRequest(
                "same-request", 2, null, "一句话", null, null, null, null,
                true, List.of(), true));

        assertEquals("ISL-P-000123", result.postNo());
        verify(postRepository, never()).saveAndFlush(any());
    }

    @Test
    void unauthenticatedVisitorCanReadPublishedDetail() {
        CommunityPost post = publishedPost(2L, "真实昵称");
        post.setAnonymous(true);
        when(postRepository.findByIdAndDeletedAtIsNull(9L)).thenReturn(java.util.Optional.of(post));
        when(postTagRepository.findByPostIds(anyList())).thenReturn(List.of());
        when(tagRepository.findAllByIdIn(anyCollection())).thenReturn(List.of());
        when(interactionRepository.countByPostIds(anyCollection())).thenReturn(List.of());

        assertEquals("匿名岛民", postService.detail(null, 9L).authorAlias());
        verify(interactionRepository, never()).findByPostAndUser(any(), any());
    }

    @Test
    void feedUsesOneAggregateCountQuery() {
        CommunityPost post = publishedPost(2L, "作者");
        stubEmptyFeed(post);

        postService.feed(7L, null, 10, null);

        verify(interactionRepository).countByPostIds(anyCollection());
        verify(interactionRepository, never()).countByPostAndType(any(), any(com.island.community.interaction.domain.InteractionType.class));
    }

    private void stubEmptyFeed(CommunityPost post) {
        when(postRepository.findPublishedFeed(eq(PostStatus.PUBLISHED), isNull(),
                anyCollection(), isNull(), any(PageRequest.class)))
                .thenReturn(new SliceImpl<>(List.of(post), PageRequest.of(0, 10), false));
        UserBlock block = new UserBlock(7L, 99L);
        when(blockRepository.findAllInvolving(7L)).thenReturn(List.of(block));
        when(postTagRepository.findByPostIds(anyList())).thenReturn(List.of());
        when(interactionRepository.countByPostIds(anyCollection())).thenReturn(List.of());
    }

    private CommunityPost publishedPost(Long authorId, String alias) {
        CommunityPost post = new CommunityPost("ISL-P-000001", authorId,
                PostType.DRIFT_BOTTLE, PostSourceType.USER);
        post.setStatus(PostStatus.PUBLISHED);
        post.setContent("今天有一点微光");
        post.setAuthorAlias(alias);
        post.setAnonymous(true);
        return post;
    }
}
