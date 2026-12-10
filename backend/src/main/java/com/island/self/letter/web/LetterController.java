package com.island.self.letter.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.Items;
import com.island.common.auth.CurrentUser;
import com.island.self.letter.dto.LetterCreateRequest;
import com.island.self.letter.dto.LetterOpenView;
import com.island.self.letter.dto.LetterView;
import com.island.self.letter.service.LetterService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/letters")
@RequiredArgsConstructor
public class LetterController {

    private final LetterService letterService;

    @PostMapping
    public ApiResponse<LetterView> create(@CurrentUser Long userId,
                                          @Valid @RequestBody LetterCreateRequest request) {
        return ApiResponse.ok(letterService.create(userId, request));
    }

    @GetMapping
    public ApiResponse<Items<LetterView>> list(@CurrentUser Long userId) {
        return ApiResponse.ok(letterService.list(userId));
    }

    @PostMapping("/{id}/open")
    public ApiResponse<LetterOpenView> open(@CurrentUser Long userId, @PathVariable Long id) {
        return ApiResponse.ok(letterService.open(userId, id));
    }
}
