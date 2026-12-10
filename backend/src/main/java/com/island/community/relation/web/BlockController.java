package com.island.community.relation.web;

import com.island.common.api.ApiResponse;
import com.island.common.auth.CurrentUser;
import com.island.community.relation.dto.BlockResult;
import com.island.community.relation.service.BlockService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/blocks")
@RequiredArgsConstructor
public class BlockController {

    private final BlockService blockService;

    @PostMapping("/{userId}")
    public ApiResponse<BlockResult> block(@CurrentUser Long currentUserId, @PathVariable Long userId) {
        return ApiResponse.ok(blockService.block(currentUserId, userId));
    }

    @DeleteMapping("/{userId}")
    public ApiResponse<BlockResult> unblock(@CurrentUser Long currentUserId, @PathVariable Long userId) {
        return ApiResponse.ok(blockService.unblock(currentUserId, userId));
    }
}
