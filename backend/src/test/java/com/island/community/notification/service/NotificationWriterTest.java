package com.island.community.notification.service;

import com.island.community.notification.domain.NotificationType;
import com.island.community.notification.repository.NotificationRepository;
import org.junit.jupiter.api.Test;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class NotificationWriterTest {

    @Test
    void systemReviewNotificationIsDeduplicatedWhenActorIsNull() {
        NotificationRepository repository = mock(NotificationRepository.class);
        when(repository.existsByUserIdAndTypeCodeAndPostIdAndActorIdIsNull(
                1L, NotificationType.REVIEW_PASS, 9L)).thenReturn(false, true);
        NotificationWriter writer = new NotificationWriter(repository);
        NotificationCommand command = new NotificationCommand(1L, NotificationType.REVIEW_PASS,
                null, 9L, "标题");

        writer.write(command);
        writer.write(command);

        verify(repository, times(1)).insertIgnore(eq(1L), eq("review_pass"), any(),
                eq(9L), eq("标题"), any());
    }
}
