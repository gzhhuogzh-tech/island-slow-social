package com.island.self.letter.service;

import com.island.common.support.Times;
import com.island.community.notification.domain.NotificationType;
import com.island.community.notification.repository.NotificationRepository;
import com.island.self.letter.domain.AppLetter;
import com.island.self.letter.repository.AppLetterRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 到期信的通知与 notified 标记放在同一事务：要么都成功，要么下轮重扫，避免漏发或重发。
 */
@Service
@RequiredArgsConstructor
public class LetterDeliveryService {

    private static final String NOTIFICATION_TITLE = "灯塔来信";

    private final AppLetterRepository letterRepository;
    private final NotificationRepository notificationRepository;

    @Transactional
    public boolean deliver(Long letterId) {
        AppLetter letter = letterRepository.findById(letterId).orElse(null);
        if (letter == null || Boolean.TRUE.equals(letter.getNotified())
                || letter.getDeliverAt().isAfter(Times.now())) {
            return false;
        }
        notificationRepository.insertIgnore(letter.getUserId(),
                NotificationType.LETTER_ARRIVED.code(), null, null,
                NOTIFICATION_TITLE, Times.now());
        letter.setNotified(Boolean.TRUE);
        return true;
    }
}
