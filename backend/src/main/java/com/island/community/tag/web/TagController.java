package com.island.community.tag.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.Items;
import com.island.community.tag.dto.TagView;
import com.island.community.tag.service.TagService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tags")
@RequiredArgsConstructor
public class TagController {

    private final TagService tagService;

    @GetMapping
    public ApiResponse<Items<TagView>> list() {
        return ApiResponse.ok(Items.of(tagService.listActive()));
    }
}
