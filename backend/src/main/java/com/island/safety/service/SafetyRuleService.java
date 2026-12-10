package com.island.safety.service;

import com.island.safety.domain.SafetyHotline;
import com.island.safety.domain.SafetyKeyword;
import com.island.safety.dto.SafetyMatch;
import com.island.safety.repository.SafetyHotlineRepository;
import com.island.safety.repository.SafetyKeywordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class SafetyRuleService {

    private final SafetyKeywordRepository keywordRepository;
    private final SafetyHotlineRepository hotlineRepository;

    /** 关键词是低频配置，加载一次后复用；重启或改词后重新加载即可。 */
    private volatile List<SafetyKeyword> cachedKeywords;

    /**
     * 关键词基线匹配；返回 null 表示未命中。
     */
    @Transactional(readOnly = true)
    public SafetyMatch match(String text) {
        if (text == null || text.isBlank()) {
            return null;
        }
        List<SafetyKeyword> hits = enabledKeywords().stream()
                .filter(keyword -> text.contains(keyword.getKeywordText()))
                .toList();
        if (hits.isEmpty()) {
            return null;
        }
        SafetyKeyword top = hits.stream()
                .max(Comparator.comparingInt(SafetyKeyword::riskLevelValue)
                        .thenComparingInt(SafetyKeyword::actionCodeValue))
                .orElseThrow();
        List<String> matched = hits.stream().map(SafetyKeyword::getKeywordText).toList();
        return new SafetyMatch(matched, top.getCategoryCode(),
                top.riskLevelValue(), top.actionCodeValue(), top.getKeywordText());
    }

    private List<SafetyKeyword> enabledKeywords() {
        List<SafetyKeyword> keywords = cachedKeywords;
        if (keywords != null) {
            return keywords;
        }
        synchronized (this) {
            if (cachedKeywords == null) {
                cachedKeywords = List.copyOf(keywordRepository.findAllByEnabledTrue());
            }
            return cachedKeywords;
        }
    }

    @Transactional(readOnly = true)
    public Optional<SafetyHotline> defaultHotline() {
        Optional<SafetyHotline> preferred =
                hotlineRepository.findFirstByActiveTrueAndDefaultHotlineTrueOrderByPriorityAsc();
        return preferred.isPresent() ? preferred : hotlineRepository.findFirstByActiveTrueOrderByPriorityAsc();
    }
}
