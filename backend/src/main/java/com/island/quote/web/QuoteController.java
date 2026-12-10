package com.island.quote.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.Items;
import com.island.quote.dto.QuoteView;
import com.island.quote.service.QuoteService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/quotes")
@RequiredArgsConstructor
public class QuoteController {

    private final QuoteService quoteService;

    @GetMapping
    public ApiResponse<Items<QuoteView>> random(@RequestParam(required = false) String scene,
                                                @RequestParam(defaultValue = "1") int count) {
        return ApiResponse.ok(quoteService.random(scene, count));
    }
}
