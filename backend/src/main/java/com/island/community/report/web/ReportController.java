package com.island.community.report.web;

import com.island.common.api.ApiResponse;
import com.island.common.auth.CurrentUser;
import com.island.community.report.dto.ReportCreateRequest;
import com.island.community.report.dto.ReportCreatedView;
import com.island.community.report.service.ReportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @PostMapping
    public ApiResponse<ReportCreatedView> report(@CurrentUser Long userId,
                                                 @Valid @RequestBody ReportCreateRequest request) {
        return ApiResponse.ok(reportService.report(userId, request));
    }
}
