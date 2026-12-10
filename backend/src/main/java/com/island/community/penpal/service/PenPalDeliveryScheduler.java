package com.island.community.penpal.service;

import com.island.common.support.Times;
import com.island.community.penpal.domain.PrivateMessageStatus;
import com.island.community.penpal.repository.PrivateMessageRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class PenPalDeliveryScheduler {

    private static final Logger log = LoggerFactory.getLogger(PenPalDeliveryScheduler.class);
    private static final int BATCH_SIZE = 100;

    private final PenPalDeliveryService deliveryService;
    private final PrivateMessageRepository messageRepository;

    /**
     * 每 60 秒扫已送达未通知的慢信；单条失败只记日志，下一轮重试，不阻断其他信。
     */
    @Scheduled(fixedDelayString = "${app.pen-pal.scan-interval-ms:60000}")
    public void deliverDueLetters() {
        List<Long> dueMessageIds = messageRepository
                .findDueUnnotified(Times.now(), PrivateMessageStatus.NORMAL,
                        PageRequest.of(0, BATCH_SIZE)).stream()
                .map(message -> message.getId())
                .toList();
        for (Long messageId : dueMessageIds) {
            try {
                deliveryService.deliver(messageId);
            } catch (Exception e) {
                log.warn("笔友信件送达通知失败，messageId={}，下一轮重试", messageId, e);
            }
        }
    }
}
