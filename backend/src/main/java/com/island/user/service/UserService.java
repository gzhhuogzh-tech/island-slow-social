package com.island.user.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.auth.TokenService;
import com.island.common.support.BusinessNoGenerator;
import com.island.common.support.Times;
import com.island.user.domain.AppUser;
import com.island.user.domain.UserStatus;
import com.island.user.dto.LoginData;
import com.island.user.dto.UpdateProfileRequest;
import com.island.user.dto.UserView;
import com.island.user.repository.AppUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.concurrent.ThreadLocalRandom;

@Service
@RequiredArgsConstructor
public class UserService {

    private final AppUserRepository userRepository;
    private final TokenService tokenService;
    private final BusinessNoGenerator noGenerator;

    @Transactional
    public LoginData guest(String nickname) {
        return issueLogin(createUser(nickname), false);
    }

    /**
     * 建公开资料（游客与注册账号共用）；昵称留空时用岛民编号兜底。
     */
    @Transactional
    public AppUser createUser(String nickname) {
        String displayName = nickname == null || nickname.isBlank()
                ? "岛民·" + String.format("%04d", ThreadLocalRandom.current().nextInt(10_000))
                : nickname.trim();
        // 先落库拿自增 id，再用正式编号回填，避免 max(id)+1 的并发重号窗口。
        AppUser user = new AppUser(noGenerator.temporary(), displayName);
        user.setLastLoginAt(Times.now());
        userRepository.saveAndFlush(user);
        user.setUserNo(noGenerator.format("ISL-", user.getId()));
        return user;
    }

    public LoginData issueLogin(AppUser user, boolean registered) {
        TokenService.IssuedToken issued = tokenService.issue(user.getId());
        return new LoginData(issued.token(), issued.expiresAt(), UserView.from(user), registered);
    }

    @Transactional(readOnly = true)
    public AppUser requireActiveUser(Long userId) {
        return userRepository.findActiveById(userId, UserStatus.ACTIVE)
                .orElseThrow(() -> new ApiException(ErrorCode.UNAUTHORIZED, "登录已失效"));
    }

    @Transactional(readOnly = true)
    public UserView me(Long userId) {
        return UserView.from(requireActiveUser(userId));
    }

    @Transactional
    public UserView updateProfile(Long userId, UpdateProfileRequest request) {
        AppUser user = requireActiveUser(userId);
        if (request.nickname() != null) {
            String nickname = request.nickname().trim();
            if (nickname.isEmpty()) {
                throw new ApiException(ErrorCode.VALIDATION_FAILED, "昵称不能为空");
            }
            user.setNickname(nickname);
        }
        if (request.bio() != null) {
            String bio = request.bio().trim();
            user.setBio(bio.isEmpty() ? null : bio);
        }
        return UserView.from(user);
    }
}
