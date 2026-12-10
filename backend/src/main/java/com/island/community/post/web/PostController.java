package com.island.community.post.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.CursorPage;
import com.island.common.auth.CurrentUser;
import com.island.common.auth.TokenFilter;
import com.island.community.post.dto.InteractionView;
import com.island.community.post.dto.MyPostItem;
import com.island.community.post.dto.PostCreateRequest;
import com.island.community.post.dto.PostCreatedView;
import com.island.community.post.dto.PostDetailView;
import com.island.community.post.dto.PostFeedItem;
import com.island.community.post.service.PostService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/posts")
@RequiredArgsConstructor
public class PostController {

    private final PostService postService;

    @PostMapping
    public ApiResponse<PostCreatedView> create(@CurrentUser Long userId,
                                               @Valid @RequestBody PostCreateRequest request) {
        return ApiResponse.ok(postService.create(userId, request));
    }

    @PostMapping("/{id}/submit")
    public ApiResponse<PostCreatedView> submit(@CurrentUser Long userId, @PathVariable Long id) {
        return ApiResponse.ok(postService.submit(userId, id));
    }

    @GetMapping("/feed")
    public ApiResponse<CursorPage<PostFeedItem>> feed(
            @RequestAttribute(name = TokenFilter.USER_ID_ATTRIBUTE, required = false) Long userId,
            @RequestParam(required = false) Long cursor,
            @RequestParam(defaultValue = "10") int limit,
            @RequestParam(required = false) Long tagId) {
        return ApiResponse.ok(postService.feed(userId, cursor, limit, tagId));
    }

    @GetMapping("/following")
    public ApiResponse<CursorPage<PostFeedItem>> following(
            @CurrentUser Long userId,
            @RequestParam(required = false) Long cursor,
            @RequestParam(defaultValue = "10") int limit) {
        return ApiResponse.ok(postService.followingFeed(userId, cursor, limit));
    }

    @GetMapping("/collected")
    public ApiResponse<CursorPage<PostFeedItem>> collected(@CurrentUser Long userId,
                                                           @RequestParam(required = false) Long cursor,
                                                           @RequestParam(defaultValue = "10") int limit) {
        return ApiResponse.ok(postService.collected(userId, cursor, limit));
    }

    @GetMapping("/mine")
    public ApiResponse<CursorPage<MyPostItem>> mine(@CurrentUser Long userId,
                                                    @RequestParam(required = false) Long cursor,
                                                    @RequestParam(defaultValue = "10") int limit) {
        return ApiResponse.ok(postService.mine(userId, cursor, limit));
    }

    @GetMapping("/{id}")
    public ApiResponse<PostDetailView> detail(@CurrentUser Long userId, @PathVariable Long id) {
        return ApiResponse.ok(postService.detail(userId, id));
    }

    /**
     * HarmonyOS 的 http.RequestMethod 没有 PATCH，客户端走 POST，同路径同请求体等价。
     */
    @RequestMapping(value = "/{id}", method = {RequestMethod.PATCH, RequestMethod.POST})
    public ApiResponse<PostCreatedView> update(@CurrentUser Long userId, @PathVariable Long id,
                                               @Valid @RequestBody PostCreateRequest request) {
        return ApiResponse.ok(postService.update(userId, id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@CurrentUser Long userId, @PathVariable Long id) {
        postService.delete(userId, id);
        return ApiResponse.ok();
    }

    @PutMapping("/{id}/interactions/{type}")
    public ApiResponse<InteractionView> addInteraction(@CurrentUser Long userId, @PathVariable Long id,
                                                       @PathVariable int type) {
        return ApiResponse.ok(postService.interact(userId, id, type, true));
    }

    @DeleteMapping("/{id}/interactions/{type}")
    public ApiResponse<InteractionView> removeInteraction(@CurrentUser Long userId, @PathVariable Long id,
                                                          @PathVariable int type) {
        return ApiResponse.ok(postService.interact(userId, id, type, false));
    }
}
