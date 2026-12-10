package com.island.user.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.user.repository.UserCredentialRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 登录态判定：有凭证才算注册用户，游客没有凭证。不往 app_user 加列，避免资料表混入认证字段。
 */
@Component
@RequiredArgsConstructor
public class RegisteredUserGuard {

    private final UserCredentialRepository credentialRepository;

    public boolean isRegistered(Long userId) {
        return userId != null && credentialRepository.existsByUserId(userId);
    }

    public void requireRegistered(Long userId, String message) {
        if (!isRegistered(userId)) {
            throw new ApiException(ErrorCode.FORBIDDEN, message);
        }
    }
}
