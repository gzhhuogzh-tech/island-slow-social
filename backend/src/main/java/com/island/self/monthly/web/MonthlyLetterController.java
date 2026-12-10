package com.island.self.monthly.web;

import com.island.common.api.ApiResponse;
import com.island.common.auth.CurrentUser;
import com.island.self.monthly.dto.MonthlyLetterView;
import com.island.self.monthly.service.MonthlyLetterService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/monthly-letter")
@RequiredArgsConstructor
public class MonthlyLetterController {

    private final MonthlyLetterService monthlyLetterService;

    @GetMapping
    public ApiResponse<MonthlyLetterView> letter(@CurrentUser Long userId,
                                                 @RequestParam(required = false) String month) {
        return ApiResponse.ok(monthlyLetterService.letter(userId, month));
    }
}
