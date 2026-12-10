package com.island.safety.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.Items;
import com.island.safety.dto.HotlineView;
import com.island.safety.repository.SafetyHotlineRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/safety")
@RequiredArgsConstructor
public class HotlineController {

    private final SafetyHotlineRepository hotlineRepository;

    @GetMapping("/hotlines")
    public ApiResponse<Items<HotlineView>> list() {
        List<HotlineView> items = hotlineRepository
                .findAllByActiveTrueOrderByPriorityAscIdAsc().stream()
                .map(HotlineView::from)
                .toList();
        return ApiResponse.ok(Items.of(items));
    }
}
