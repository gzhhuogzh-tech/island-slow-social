package com.island.community.notification.service;

import com.island.common.support.Times;
import com.island.community.notification.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * 通知落库独立事务：主流程已提交后执行，权限/外键/唯一键问题都只影响这一条通知。
 */
@Component
@RequiredArgsConstructor
public class NotificationWriter {

    private final NotificationRepository notificationRepository;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void write(NotificationCommand command) {
        if (command.actorId() == null && notificationRepository
                .existsByUserIdAndTypeCodeAndPostIdAndActorIdIsNull(
                        command.userId(), command.type(), command.postId())) {
            return;
        }
        notificationRepository.insertIgnore(command.userId(), command.type().code(),
                command.actorId(), command.postId(), command.titleSnapshot(), Times.now());
    }
}
