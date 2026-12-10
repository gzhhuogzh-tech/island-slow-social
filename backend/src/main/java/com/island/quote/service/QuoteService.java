package com.island.quote.service;

import com.island.common.api.Items;
import com.island.quote.domain.Quote;
import com.island.quote.dto.QuoteView;
import com.island.quote.repository.QuoteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;

@Service
@RequiredArgsConstructor
public class QuoteService {

    private static final Set<String> SCENES = Set.of("cover", "home", "blank", "cove", "keeper");
    private static final int MAX_COUNT = 5;

    private final QuoteRepository quoteRepository;

    /**
     * 未知 scene 返回空列表，交给客户端用本地兜底，不报错阻断页面。
     */
    @Transactional(readOnly = true)
    public Items<QuoteView> random(String scene, int count) {
        if (scene == null || !SCENES.contains(scene)) {
            return Items.of(List.of());
        }
        int size = Math.max(1, Math.min(count, MAX_COUNT));
        List<Quote> quotes = new ArrayList<>(quoteRepository.findEnabledByScene(scene));
        Collections.shuffle(quotes, ThreadLocalRandom.current());
        return Items.of(quotes.stream()
                .limit(size)
                .map(quote -> new QuoteView(quote.getContent()))
                .toList());
    }
}
