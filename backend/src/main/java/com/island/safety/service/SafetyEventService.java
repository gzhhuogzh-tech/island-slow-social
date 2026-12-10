package com.island.safety.service;

import com.island.common.support.BusinessNoGenerator;
import com.island.safety.domain.SafetyEvent;
import com.island.safety.domain.SafetyEventSource;
import com.island.safety.dto.SafetyMatch;
import com.island.safety.repository.SafetyEventRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class SafetyEventService {

    private final SafetyEventRepository eventRepository;
    private final BusinessNoGenerator noGenerator;

    /**
     * 台账只保存 SHA-256 摘要与规则快照，不保存触发原文。
     */
    @Transactional
    public SafetyEvent record(SafetyMatch match, String originalText, Long userId, Long sessionId,
                              Long messageId, SafetyEventSource source, Long hotlineId) {
        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("keywords", match.matchedKeywords());
        snapshot.put("categoryCode", match.categoryCode());
        snapshot.put("riskLevel", match.riskLevel());
        snapshot.put("actionCode", match.actionCode());
        // 先落库拿自增 id，再用正式编号回填，避免 max(id)+1 的并发重号窗口。
        SafetyEvent event = new SafetyEvent(noGenerator.temporary(), userId, sessionId, messageId,
                source, sha256(originalText), snapshot, match.riskLevel(), match.actionCode(),
                hotlineId);
        eventRepository.saveAndFlush(event);
        event.setEventNo(noGenerator.format("ISL-SE-", event.getId()));
        return event;
    }

    public static String sha256(String text) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] raw = digest.digest((text == null ? "" : text).getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(raw.length * 2);
            for (byte b : raw) {
                hex.append(Character.forDigit((b >> 4) & 0xF, 16));
                hex.append(Character.forDigit(b & 0xF, 16));
            }
            return hex.toString();
        } catch (Exception e) {
            throw new IllegalStateException("SHA-256 计算失败", e);
        }
    }
}
