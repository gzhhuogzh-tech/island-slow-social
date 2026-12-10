package com.island.self.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.Items;
import com.island.common.auth.CurrentUser;
import com.island.self.dto.ActivityView;
import com.island.self.dto.CareRecordFinishRequest;
import com.island.self.dto.CareRecordStartRequest;
import com.island.self.dto.CareRecordView;
import com.island.self.service.SelfCareService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/selfcare")
@RequiredArgsConstructor
public class SelfCareController {

    private final SelfCareService selfCareService;

    @GetMapping("/activities")
    public ApiResponse<Items<ActivityView>> activities() {
        return ApiResponse.ok(Items.of(selfCareService.activities()));
    }

    @PostMapping("/records")
    public ApiResponse<CareRecordView> start(@CurrentUser Long userId,
                                             @Valid @RequestBody CareRecordStartRequest request) {
        return ApiResponse.ok(selfCareService.start(userId, request));
    }

    // HarmonyOS 的 http.RequestMethod 没有 PATCH，这里同时接受 POST，见 API-spec §0.6
    @RequestMapping(value = "/records/{id}/finish", method = { RequestMethod.PATCH, RequestMethod.POST })
    public ApiResponse<CareRecordView> finish(@CurrentUser Long userId, @PathVariable Long id,
                                              @Valid @RequestBody CareRecordFinishRequest request) {
        return ApiResponse.ok(selfCareService.finish(userId, id, request));
    }
}
