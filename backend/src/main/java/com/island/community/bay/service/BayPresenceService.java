package com.island.community.bay.service;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.community.bay.dto.BayBreathView;
import com.island.community.bay.dto.BayLightView;
import com.island.community.bay.dto.BayPresenceView;
import com.island.community.bay.dto.BayStateView;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;

/**
 * 同频海湾只存在于进程内存：离开/超时即熄灭，重启即清空，这是产品承诺。
 * 单实例 MVP，不落库、不加锁。
 */
@Service
public class BayPresenceService {

    private static final long TTL_MILLIS = 30_000L;
    private static final int MAX_LIGHTS = 50;
    private static final long BREATH_CYCLE_MILLIS = 10_000L;
    private static final long INHALE_MILLIS = 4_000L;
    private static final long EXHALE_MILLIS = 6_000L;
    private static final Set<String> MOOD_CODES =
            Set.of("sunny_breeze", "sea_fog", "undercurrent", "storm", "");

    private final Map<String, Presence> lights = new ConcurrentHashMap<>();
    /** 保留 userId 到 lightId 的映射，重复心跳复用同一颗光点。 */
    private final Map<Long, String> lightIdsByUser = new ConcurrentHashMap<>();

    public BayPresenceView presence(Long userId, String moodCode) {
        String normalizedMood = moodCode == null ? "" : moodCode;
        if (!MOOD_CODES.contains(normalizedMood)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "moodCode 取值不合法");
        }
        long now = System.currentTimeMillis();
        cleanupExpired(now);
        String lightId = lightIdsByUser.computeIfAbsent(userId, key -> newLightId());
        lights.put(lightId, new Presence(userId, normalizedMood, now));
        return new BayPresenceView(lightId, lights.size());
    }

    public BayStateView state() {
        long now = System.currentTimeMillis();
        cleanupExpired(now);
        List<BayLightView> visible = lights.entrySet().stream()
                .limit(MAX_LIGHTS)
                .map(entry -> new BayLightView(entry.getKey(), entry.getValue().moodCode()))
                .toList();
        return new BayStateView(lights.size(), visible,
                new BayBreathView(INHALE_MILLIS, EXHALE_MILLIS, breathEpoch(now)));
    }

    public void leave(Long userId) {
        cleanupExpired(System.currentTimeMillis());
        String lightId = lightIdsByUser.remove(userId);
        if (lightId != null) {
            lights.remove(lightId);
        }
    }

    /** 每次请求顺手清理；ConcurrentHashMap 的弱一致迭代允许并发清理而不加锁。 */
    private void cleanupExpired(long now) {
        for (Map.Entry<String, Presence> entry : lights.entrySet()) {
            Presence presence = entry.getValue();
            if (now - presence.lastSeen() > TTL_MILLIS
                    && lights.remove(entry.getKey(), presence)) {
                lightIdsByUser.remove(presence.userId(), entry.getKey());
            }
        }
    }

    private long breathEpoch(long now) {
        return now - now % BREATH_CYCLE_MILLIS;
    }

    private String newLightId() {
        String candidate = String.format("%08x", ThreadLocalRandom.current().nextInt());
        while (lights.containsKey(candidate)) {
            candidate = String.format("%08x", ThreadLocalRandom.current().nextInt());
        }
        return candidate;
    }

    private record Presence(Long userId, String moodCode, long lastSeen) {
    }
}
