package com.island.safety.service;

import com.island.safety.domain.SafetyKeyword;
import com.island.safety.repository.SafetyHotlineRepository;
import com.island.safety.repository.SafetyKeywordRepository;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SafetyRuleServiceTest {

    @Test
    void keywordRulesAreReusedAcrossMatches() {
        SafetyKeywordRepository keywordRepository = mock(SafetyKeywordRepository.class);
        SafetyHotlineRepository hotlineRepository = mock(SafetyHotlineRepository.class);
        SafetyKeyword keyword = mock(SafetyKeyword.class);
        when(keyword.getKeywordText()).thenReturn("绝望");
        when(keyword.getCategoryCode()).thenReturn("self_harm");
        when(keyword.riskLevelValue()).thenReturn(4);
        when(keyword.actionCodeValue()).thenReturn(2);
        when(keywordRepository.findAllByEnabledTrue()).thenReturn(List.of(keyword));
        SafetyRuleService service = new SafetyRuleService(keywordRepository, hotlineRepository);

        assertEquals("self_harm", service.match("我有点绝望").categoryCode());
        assertEquals("self_harm", service.match("还是很绝望").categoryCode());

        verify(keywordRepository).findAllByEnabledTrue();
    }
}
