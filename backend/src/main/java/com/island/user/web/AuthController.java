package com.island.user.web;

import com.island.common.api.ApiResponse;
import com.island.user.dto.GuestRequest;
import com.island.user.dto.LoginData;
import com.island.user.dto.LoginRequest;
import com.island.user.dto.RegisterRequest;
import com.island.user.service.AccountService;
import com.island.user.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;
    private final AccountService accountService;

    @PostMapping("/guest")
    public ApiResponse<LoginData> guest(@Valid @RequestBody(required = false) GuestRequest request) {
        return ApiResponse.ok(userService.guest(request == null ? null : request.nickname()));
    }

    @PostMapping("/register")
    public ApiResponse<LoginData> register(@Valid @RequestBody RegisterRequest request) {
        return ApiResponse.ok(accountService.register(request));
    }

    @PostMapping("/login")
    public ApiResponse<LoginData> login(@Valid @RequestBody LoginRequest request) {
        return ApiResponse.ok(accountService.login(request));
    }
}
