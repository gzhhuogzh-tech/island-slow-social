package com.island.self.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.Items;
import com.island.common.auth.CurrentUser;
import com.island.self.dto.MoodCreateRequest;
import com.island.self.dto.MoodView;
import com.island.self.service.MoodService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/moods")
@RequiredArgsConstructor
public class MoodController {

    private final MoodService moodService;

    @PostMapping
    public ApiResponse<MoodView> create(@CurrentUser Long userId,
                                       @Valid @RequestBody MoodCreateRequest request) {
        return ApiResponse.ok(moodService.create(userId, request));
    }

    @GetMapping
    public ApiResponse<Items<MoodView>> list(@CurrentUser Long userId,
                                             @RequestParam(defaultValue = "30") int limit) {
        return ApiResponse.ok(Items.of(moodService.listRecent(userId, limit)));
    }
}
