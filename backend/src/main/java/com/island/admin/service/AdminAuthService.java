package com.island.admin.service;

import com.island.admin.domain.AdminAccount;
import com.island.admin.dto.AdminAuthViews.*;
import com.island.admin.repository.AdminAccountRepository;
import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.auth.TokenService;
import com.island.common.support.Times;
import com.island.user.security.PasswordHasher;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;

/**
 * 后台登录：独立账号体系、PBKDF2 校验、连续失败 5 次锁 10 分钟。
 */
@Service
@RequiredArgsConstructor
public class AdminAuthService {

    private static final int MAX_FAILED_COUNT = 5;
    private static final Duration LOCK_DURATION = Duration.ofMinutes(10);

    private final AdminAccountRepository adminRepository;
    private final TokenService tokenService;

    /** 不加事务：失败计数要在抛 40101/42901 之前独立提交。 */
    public AdminLoginView login(String username, String password) {
        String name = username == null ? "" : username.trim();
        AdminAccount admin = adminRepository.findByUsername(name)
                .orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
        if (!admin.isEnabled()) {
            throw new ApiException(ErrorCode.FORBIDDEN, "账号已停用");
        }
        LocalDateTime now = Times.now();
        if (admin.getLockedUntil() != null) {
            if (now.isBefore(admin.getLockedUntil())) {
                throw new ApiException(ErrorCode.RATE_LIMITED, "尝试过于频繁，请 10 分钟后再试");
            }
            admin.setFailedCount(0);
            admin.setLockedUntil(null);
        }
        if (!PasswordHasher.matches(password, admin.getPasswordSalt(), admin.getIterations(),
                admin.getPasswordHash())) {
            admin.recordFailure(now, MAX_FAILED_COUNT, LOCK_DURATION);
            adminRepository.save(admin);
            boolean locked = admin.getLockedUntil() != null;
            throw locked
                    ? new ApiException(ErrorCode.RATE_LIMITED, "尝试过于频繁，请 10 分钟后再试")
                    : new ApiException(ErrorCode.UNAUTHORIZED);
        }
        admin.recordSuccess(now);
        adminRepository.save(admin);
        TokenService.IssuedToken issued = tokenService.issueAdmin(admin.getId());
        return new AdminLoginView(issued.token(), issued.expiresAt(), AdminView.from(admin));
    }

    public AdminAccount requireActive(Long adminId) {
        AdminAccount admin = adminRepository.findById(adminId)
                .orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED));
        if (!admin.isEnabled()) {
            throw new ApiException(ErrorCode.FORBIDDEN, "账号已停用");
        }
        return admin;
    }

    public AdminView me(Long adminId) {
        return AdminView.from(requireActive(adminId));
    }

    public void changePassword(Long adminId, String oldPassword, String newPassword) {
        AdminAccount admin = requireActive(adminId);
        if (!PasswordHasher.matches(oldPassword, admin.getPasswordSalt(), admin.getIterations(),
                admin.getPasswordHash())) {
            throw new ApiException(ErrorCode.UNAUTHORIZED, "旧密码不对");
        }
        PasswordHasher.Salted salted = PasswordHasher.hash(newPassword);
        admin.changePassword(salted.hashBase64(), salted.saltBase64(), PasswordHasher.ITERATIONS);
        adminRepository.save(admin);
    }
}
