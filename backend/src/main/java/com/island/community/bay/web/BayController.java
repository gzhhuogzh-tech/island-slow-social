package com.island.community.bay.web;

import com.island.common.api.ApiResponse;
import com.island.common.auth.CurrentUser;
import com.island.community.bay.dto.BayPresenceRequest;
import com.island.community.bay.dto.BayPresenceView;
import com.island.community.bay.dto.BayStateView;
import com.island.community.bay.service.BayPresenceService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/bay")
@RequiredArgsConstructor
public class BayController {

    private final BayPresenceService bayService;

    @PostMapping("/presence")
    public ApiResponse<BayPresenceView> presence(@CurrentUser Long userId,
                                                 @RequestBody(required = false) BayPresenceRequest request) {
        return ApiResponse.ok(bayService.presence(userId, request == null ? null : request.moodCode()));
    }

    @GetMapping("/state")
    public ApiResponse<BayStateView> state() {
        return ApiResponse.ok(bayService.state());
    }

    @PostMapping("/leave")
    public ApiResponse<Void> leave(@CurrentUser Long userId) {
        bayService.leave(userId);
        return ApiResponse.ok();
    }
}
