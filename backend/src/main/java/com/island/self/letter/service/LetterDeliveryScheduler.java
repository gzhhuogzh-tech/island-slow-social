package com.island.self.letter.service;

import com.island.common.support.Times;
import com.island.self.letter.repository.AppLetterRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class LetterDeliveryScheduler {

    private static final Logger log = LoggerFactory.getLogger(LetterDeliveryScheduler.class);
    private static final int BATCH_SIZE = 100;

    private final LetterDeliveryService letterDeliveryService;
    private final AppLetterRepository letterRepository;

    /**
     * 每 60 秒扫到期未通知的信；单条失败只记日志，下一轮重试，不阻断其他信。
     */
    @Scheduled(fixedDelayString = "${app.letter.scan-interval-ms:60000}")
    public void deliverDueLetters() {
        List<Long> dueLetterIds = letterRepository
                .findDueUnnotified(Times.now(), PageRequest.of(0, BATCH_SIZE)).stream()
                .map(letter -> letter.getId())
                .toList();
        for (Long letterId : dueLetterIds) {
            try {
                letterDeliveryService.deliver(letterId);
            } catch (Exception e) {
                log.warn("灯塔来信到期通知失败，letterId={}，下一轮重试", letterId, e);
            }
        }
    }
}
