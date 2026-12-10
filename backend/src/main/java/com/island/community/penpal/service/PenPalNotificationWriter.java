package com.island.community.penpal.service;

import com.island.common.support.Times;
import com.island.community.notification.domain.NotificationType;
import com.island.community.notification.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * 递灯通知独立事务：在 afterCommit 回调里执行，需要自己的事务，写失败只影响这一条通知。
 * actor_id 置空，通知里不暴露递灯人昵称，符合「不暴露身份」的产品承诺。
 */
@Component
@RequiredArgsConstructor
public class PenPalNotificationWriter {

    private final NotificationRepository notificationRepository;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void writePenLight(Long toUserId) {
        notificationRepository.insertIgnore(toUserId, NotificationType.PEN_LIGHT.code(),
                null, null, "有人给你递了一盏灯", Times.now());
    }
}
