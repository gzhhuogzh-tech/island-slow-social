package com.island.user.web;

import com.island.common.api.ApiResponse;
import com.island.common.auth.CurrentUser;
import com.island.user.dto.UpdateProfileRequest;
import com.island.user.dto.UserView;
import com.island.user.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    public ApiResponse<UserView> me(@CurrentUser Long userId) {
        return ApiResponse.ok(userService.me(userId));
    }

    // HarmonyOS 的 http.RequestMethod 没有 PATCH，这里同时接受 POST，见 API-spec §0.6
    @RequestMapping(value = "/me", method = { RequestMethod.PATCH, RequestMethod.POST })
    public ApiResponse<UserView> updateMe(@CurrentUser Long userId,
                                          @Valid @RequestBody UpdateProfileRequest request) {
        return ApiResponse.ok(userService.updateProfile(userId, request));
    }
}
