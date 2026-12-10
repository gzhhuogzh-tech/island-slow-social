package com.island.keeper.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.Items;
import com.island.common.auth.CurrentUser;
import com.island.keeper.dto.KeeperHistoryItem;
import com.island.keeper.dto.KeeperMessageRequest;
import com.island.keeper.dto.KeeperSendView;
import com.island.keeper.dto.KeeperSessionCreateRequest;
import com.island.keeper.dto.KeeperSessionView;
import com.island.keeper.service.KeeperService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/keeper/sessions")
@RequiredArgsConstructor
public class KeeperController {

    private final KeeperService keeperService;

    @PostMapping
    public ApiResponse<KeeperSessionView> createSession(
            @CurrentUser Long userId, @Valid @RequestBody KeeperSessionCreateRequest request) {
        return ApiResponse.ok(keeperService.createSession(userId, request));
    }

    @GetMapping("/{id}")
    public ApiResponse<KeeperSessionView> session(@CurrentUser Long userId, @PathVariable Long id) {
        return ApiResponse.ok(keeperService.session(userId, id));
    }

    @PostMapping("/{id}/messages")
    public ApiResponse<KeeperSendView> send(@CurrentUser Long userId, @PathVariable Long id,
                                            @Valid @RequestBody KeeperMessageRequest request) {
        return ApiResponse.ok(keeperService.send(userId, id, request));
    }

    @GetMapping("/{id}/messages")
    public ApiResponse<Items<KeeperHistoryItem>> history(
            @CurrentUser Long userId, @PathVariable Long id,
            @RequestParam(defaultValue = "0") int afterSeq) {
        return ApiResponse.ok(keeperService.history(userId, id, afterSeq));
    }
}
