package com.island.self.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.CursorPage;
import com.island.common.auth.CurrentUser;
import com.island.self.dto.GlimmerCreateRequest;
import com.island.self.dto.GlimmerView;
import com.island.self.service.GlimmerService;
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
@RequestMapping("/api/glimmers")
@RequiredArgsConstructor
public class GlimmerController {

    private final GlimmerService glimmerService;

    @PostMapping
    public ApiResponse<GlimmerView> create(@CurrentUser Long userId,
                                          @Valid @RequestBody GlimmerCreateRequest request) {
        return ApiResponse.ok(glimmerService.create(userId, request));
    }

    @GetMapping
    public ApiResponse<CursorPage<GlimmerView>> timeline(@CurrentUser Long userId,
                                                         @RequestParam(required = false) Long cursor,
                                                         @RequestParam(defaultValue = "20") int limit) {
        return ApiResponse.ok(glimmerService.timeline(userId, cursor, limit));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@CurrentUser Long userId, @PathVariable Long id) {
        glimmerService.delete(userId, id);
        return ApiResponse.ok();
    }
}
