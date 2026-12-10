package com.island.admin.keeper.web;

import com.island.admin.keeper.dto.AdminKeeperViews.*;
import com.island.admin.keeper.service.AdminKeeperService;
import com.island.common.api.ApiResponse;
import com.island.common.api.Items;
import com.island.common.auth.CurrentAdmin;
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
@RequestMapping("/api/admin/keeper")
@RequiredArgsConstructor
public class AdminKeeperController {

    private final AdminKeeperService adminKeeperService;

    @GetMapping("/sessions")
    public ApiResponse<Items<AdminKeeperSessionItem>> list(
            @CurrentAdmin Long adminId,
            @RequestParam(defaultValue = "open") String scope,
            @RequestParam(defaultValue = "50") int limit) {
        return ApiResponse.ok(Items.of(adminKeeperService.list(adminId, scope, limit)));
    }

    @GetMapping("/sessions/{id}")
    public ApiResponse<AdminKeeperSessionDetail> detail(@CurrentAdmin Long adminId,
                                                       @PathVariable Long id) {
        return ApiResponse.ok(adminKeeperService.detail(adminId, id));
    }

    @PostMapping("/sessions/{id}/reply")
    public ApiResponse<AdminKeeperReplyView> reply(@CurrentAdmin Long adminId, @PathVariable Long id,
                                                   @Valid @RequestBody AdminKeeperReplyRequest request) {
        return ApiResponse.ok(adminKeeperService.reply(adminId, id, request.content()));
    }

    @PostMapping("/sessions/{id}/close")
    public ApiResponse<AdminKeeperSessionItem> close(@CurrentAdmin Long adminId, @PathVariable Long id) {
        return ApiResponse.ok(adminKeeperService.close(adminId, id));
    }
}
