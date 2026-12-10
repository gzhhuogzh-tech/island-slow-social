package com.island.common.rate;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class InMemoryRateLimiterTest {

    @Test
    void rejectsRequestsAboveThresholdForSameKey() {
        InMemoryRateLimiter limiter = new InMemoryRateLimiter();
        limiter.check("user:1|POST /api/posts", 2);
        limiter.check("user:1|POST /api/posts", 2);

        ApiException error = assertThrows(ApiException.class,
                () -> limiter.check("user:1|POST /api/posts", 2));
        assertEquals(ErrorCode.RATE_LIMITED, error.errorCode());
    }

    @Test
    void separateKeysDoNotShareThreshold() {
        InMemoryRateLimiter limiter = new InMemoryRateLimiter();
        limiter.check("user:1|POST /api/posts", 1);
        limiter.check("user:2|POST /api/posts", 1);
    }
}
