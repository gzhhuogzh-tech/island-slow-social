package com.island.community.comment.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.CursorPage;
import com.island.common.auth.CurrentUser;
import com.island.community.comment.dto.CommentCreateRequest;
import com.island.community.comment.dto.CommentCreatedView;
import com.island.community.comment.dto.PostCommentItem;
import com.island.community.comment.service.PostCommentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/posts/{postId}/comments")
@RequiredArgsConstructor
public class PostCommentController {

    private final PostCommentService commentService;

    @PostMapping
    public ApiResponse<CommentCreatedView> create(@CurrentUser Long userId,
                                                  @PathVariable Long postId,
                                                  @Valid @RequestBody CommentCreateRequest request) {
        return ApiResponse.ok(commentService.create(userId, postId, request));
    }

    @GetMapping
    public ApiResponse<CursorPage<PostCommentItem>> list(@CurrentUser Long userId,
                                                         @PathVariable Long postId,
                                                         @RequestParam(required = false) Long cursor,
                                                         @RequestParam(defaultValue = "20") int limit) {
        return ApiResponse.ok(commentService.list(userId, postId, cursor, limit));
    }

    @DeleteMapping("/{commentId}")
    public ApiResponse<Void> delete(@CurrentUser Long userId,
                                    @PathVariable Long postId,
                                    @PathVariable Long commentId) {
        commentService.delete(userId, postId, commentId);
        return ApiResponse.ok();
    }
}
