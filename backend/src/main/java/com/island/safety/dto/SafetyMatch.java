package com.island.safety.dto;

import java.util.List;

/**
 * 安全规则匹配结果；riskLevel 取最高命中项，actionCode 取同一命中项。
 */
public record SafetyMatch(List<String> matchedKeywords, String categoryCode,
                          int riskLevel, int actionCode, String primaryKeyword) {

    public boolean requiresHotline() {
        return riskLevel >= 4 || actionCode == 2;
    }

    public boolean requiresReview() {
        return riskLevel >= 3;
    }
}
