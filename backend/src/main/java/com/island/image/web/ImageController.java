package com.island.image.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.Items;
import com.island.image.dto.ImageContent;
import com.island.image.dto.ImageItem;
import com.island.image.service.ImageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

/**
 * 图片只走这个接口按 key 取，不把 uploads 目录整体映射成静态资源。
 */
@RestController
@RequestMapping("/api/images")
@RequiredArgsConstructor
public class ImageController {

    private final ImageService imageService;

    @GetMapping
    public ApiResponse<Items<ImageItem>> list() {
        return ApiResponse.ok(imageService.list());
    }

    @GetMapping("/{key}")
    public ResponseEntity<byte[]> image(@PathVariable String key) {
        ImageContent content = imageService.load(key);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(content.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePublic())
                .contentLength(content.data().length)
                .body(content.data());
    }
}
