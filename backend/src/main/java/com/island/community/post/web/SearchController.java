package com.island.community.post.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.CursorPage;
import com.island.community.post.dto.PostFeedItem;
import com.island.community.post.service.PostService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class SearchController {

    private final PostService postService;

    @GetMapping
    public ApiResponse<CursorPage<PostFeedItem>> search(@RequestParam(required = false) String q,
                                                       @RequestParam(required = false) Long cursor,
                                                       @RequestParam(defaultValue = "20") int limit) {
        return ApiResponse.ok(postService.search(q, cursor, limit));
    }
}
