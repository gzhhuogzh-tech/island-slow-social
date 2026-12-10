package com.island.user.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.support.Times;
import com.island.user.domain.AppUser;
import com.island.user.domain.UserCredential;
import com.island.user.dto.LoginData;
import com.island.user.dto.LoginRequest;
import com.island.user.dto.RegisterRequest;
import com.island.user.repository.UserCredentialRepository;
import com.island.user.security.PasswordHasher;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;

/**
 * 账号注册与登录。登录失败统一 40101，连续失败到上限才暴露 42901。
 */
@Service
@RequiredArgsConstructor
public class AccountService {

    private static final int MAX_FAILED_COUNT = 5;
    private static final Duration LOCK_DURATION = Duration.ofMinutes(10);

    private final UserCredentialRepository credentialRepository;
    private final UserService userService;

    @Transactional
    public LoginData register(RegisterRequest request) {
        String loginName = normalizeLoginName(request.loginName());
        if (credentialRepository.existsByLoginName(loginName)) {
            throw new ApiException(ErrorCode.CONFLICT, "登录名已存在");
        }
        AppUser user = userService.createUser(request.nickname());
        PasswordHasher.Salted salted = PasswordHasher.hash(request.password());
        try {
            credentialRepository.save(new UserCredential(user.getId(), loginName,
                    salted.hashBase64(), salted.saltBase64()));
        } catch (DataIntegrityViolationException e) {
            // 并发注册同一登录名：唯一键兜底，整体回滚并返回冲突。
            throw new ApiException(ErrorCode.CONFLICT, "登录名已存在");
        }
        return userService.issueLogin(user, true);
    }

    /**
     * 不加事务：失败计数必须在抛 40101/42901 前独立提交，否则会被异常回滚。
     */
    public LoginData login(LoginRequest request) {
        String loginName = normalizeLoginName(request.loginName());
        UserCredential credential = credentialRepository.findByLoginName(loginName)
                .orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));

        LocalDateTime now = Times.now();
        if (credential.getLockedUntil() != null) {
            if (now.isBefore(credential.getLockedUntil())) {
                throw new ApiException(ErrorCode.RATE_LIMITED, "尝试过于频繁，请 10 分钟后再试");
            }
            credential.setFailedCount(0);
            credential.setLockedUntil(null);
        }

        if (!PasswordHasher.matches(request.password(), credential.getPasswordSalt(),
                credential.getIterations(), credential.getPasswordHash())) {
            int failedCount = credential.getFailedCount() + 1;
            credential.setFailedCount(failedCount);
            boolean locked = failedCount >= MAX_FAILED_COUNT;
            if (locked) {
                credential.setLockedUntil(now.plus(LOCK_DURATION));
            }
            credentialRepository.save(credential);
            throw locked
                    ? new ApiException(ErrorCode.RATE_LIMITED, "尝试过于频繁，请 10 分钟后再试")
                    : new ApiException(ErrorCode.UNAUTHORIZED);
        }

        AppUser user = userService.requireActiveUser(credential.getUserId());
        credential.setFailedCount(0);
        credential.setLockedUntil(null);
        credential.setLastLoginAt(now);
        credentialRepository.save(credential);
        return userService.issueLogin(user, true);
    }

    private String normalizeLoginName(String loginName) {
        return loginName == null ? null : loginName.trim();
    }
}
