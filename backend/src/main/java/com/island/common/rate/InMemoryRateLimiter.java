package com.island.common.rate;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/**
 * MVP 单实例固定窗口频控；不依赖外部组件，进程重启后窗口自然清空。
 */
@Component
public class InMemoryRateLimiter {

    private static final long WINDOW_NANOS = 60_000_000_000L;
    private static final long CLEANUP_INTERVAL = 1024;

    private final Map<String, Window> windows = new ConcurrentHashMap<>();
    private final AtomicLong checks = new AtomicLong();

    public void check(String key, int limit) {
        long now = System.nanoTime();
        Window window = windows.computeIfAbsent(key, ignored -> new Window(now));
        synchronized (window) {
            if (now - window.startedAt >= WINDOW_NANOS) {
                window.startedAt = now;
                window.count = 0;
            }
            window.lastUsedAt = now;
            if (window.count >= limit) {
                throw new ApiException(ErrorCode.RATE_LIMITED, "操作太频繁，请稍后再试");
            }
            window.count++;
        }
        if (checks.incrementAndGet() % CLEANUP_INTERVAL == 0) {
            cleanup(now);
        }
    }

    private void cleanup(long now) {
        windows.forEach((key, window) -> {
            if (now - window.lastUsedAt >= WINDOW_NANOS * 2) {
                windows.remove(key, window);
            }
        });
    }

    private static final class Window {
        private long startedAt;
        private long lastUsedAt;
        private int count;

        private Window(long now) {
            this.startedAt = now;
            this.lastUsedAt = now;
        }
    }
}
