package com.island.community.penpal.service;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * 递灯通知放在主事务提交后写，失败只记日志：递灯成功与否以 app_pen_light 为准。
 */
@Component
@RequiredArgsConstructor
public class PenPalNotifier {

    private static final Logger log = LoggerFactory.getLogger(PenPalNotifier.class);

    private final PenPalNotificationWriter notificationWriter;

    public void notifyPenLightAfterCommit(Long toUserId) {
        Runnable action = () -> {
            try {
                notificationWriter.writePenLight(toUserId);
            } catch (Exception e) {
                log.warn("递灯通知写入失败，已忽略 toUserId={}", toUserId, e);
            }
        };
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            action.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                action.run();
            }
        });
    }
}
