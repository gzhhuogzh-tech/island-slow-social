package com.island.admin.web;

import com.island.admin.dto.AdminAuthViews.*;
import com.island.admin.service.AdminAuthService;
import com.island.common.api.ApiResponse;
import com.island.common.auth.CurrentAdmin;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/auth")
@RequiredArgsConstructor
public class AdminAuthController {

    private final AdminAuthService adminAuthService;

    @PostMapping("/login")
    public ApiResponse<AdminLoginView> login(@Valid @RequestBody AdminLoginRequest request) {
        return ApiResponse.ok(adminAuthService.login(request.username(), request.password()));
    }

    @GetMapping("/me")
    public ApiResponse<AdminView> me(@CurrentAdmin Long adminId) {
        return ApiResponse.ok(adminAuthService.me(adminId));
    }

    @PostMapping("/password")
    public ApiResponse<Void> changePassword(@CurrentAdmin Long adminId,
                                           @Valid @RequestBody AdminPasswordChangeRequest request) {
        adminAuthService.changePassword(adminId, request.oldPassword(), request.newPassword());
        return ApiResponse.ok();
    }
}
