package com.island.community.relation.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.community.relation.domain.UserBlock;
import com.island.community.relation.domain.UserBlockId;
import com.island.community.relation.dto.BlockResult;
import com.island.community.relation.repository.UserBlockRepository;
import com.island.user.repository.AppUserRepository;
import com.island.user.service.RegisteredUserGuard;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class BlockService {

    private final UserBlockRepository blockRepository;
    private final AppUserRepository userRepository;
    private final RegisteredUserGuard registeredUserGuard;

    @Transactional
    public BlockResult block(Long userId, Long targetUserId) {
        registeredUserGuard.requireRegistered(userId, "登录后才能拉黑");
        requireTarget(userId, targetUserId);
        UserBlockId id = new UserBlockId(userId, targetUserId);
        if (!blockRepository.existsById(id)) {
            blockRepository.save(new UserBlock(userId, targetUserId));
        }
        return new BlockResult(targetUserId, true);
    }

    @Transactional
    public BlockResult unblock(Long userId, Long targetUserId) {
        registeredUserGuard.requireRegistered(userId, "登录后才能拉黑");
        requireTarget(userId, targetUserId);
        blockRepository.deleteBlock(userId, targetUserId);
        return new BlockResult(targetUserId, false);
    }

    private void requireTarget(Long userId, Long targetUserId) {
        if (userId.equals(targetUserId)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "不能拉黑自己");
        }
        userRepository.findById(targetUserId)
                .filter(user -> !user.isDeleted())
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "用户不存在"));
    }
}
