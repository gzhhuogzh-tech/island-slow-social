package com.island.copy.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.Items;
import com.island.copy.dto.CopyItem;
import com.island.copy.service.CopyService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 文案供首屏使用，不鉴权。key 里带点（如 greeting.storm），PathPattern 会把整段当路径变量。
 */
@RestController
@RequestMapping("/api/copy")
@RequiredArgsConstructor
public class CopyController {

    private final CopyService copyService;

    @GetMapping
    public ApiResponse<Items<CopyItem>> list() {
        return ApiResponse.ok(copyService.list());
    }

    @GetMapping("/{key}")
    public ApiResponse<CopyItem> get(@PathVariable String key) {
        return ApiResponse.ok(copyService.get(key));
    }
}
