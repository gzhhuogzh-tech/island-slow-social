package com.island.community.penpal.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.Items;
import com.island.common.auth.CurrentUser;
import com.island.community.penpal.dto.AcceptLightView;
import com.island.community.penpal.dto.IncomingLightView;
import com.island.community.penpal.dto.PenLetterCreateRequest;
import com.island.community.penpal.dto.PenLetterSentView;
import com.island.community.penpal.dto.PenLettersView;
import com.island.community.penpal.dto.PenLightRequest;
import com.island.community.penpal.dto.PenLightResultView;
import com.island.community.penpal.dto.PenPalView;
import com.island.community.penpal.service.PenPalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/pens")
@RequiredArgsConstructor
public class PenPalController {

    private final PenPalService penPalService;

    @PostMapping("/lights")
    public ApiResponse<PenLightResultView> sendLight(@CurrentUser Long userId,
                                                     @Valid @RequestBody PenLightRequest request) {
        return ApiResponse.ok(penPalService.sendLight(userId, request));
    }

    @GetMapping("/lights/incoming")
    public ApiResponse<Items<IncomingLightView>> incomingLights(@CurrentUser Long userId) {
        return ApiResponse.ok(penPalService.incomingLights(userId));
    }

    @PostMapping("/lights/{id}/accept")
    public ApiResponse<AcceptLightView> acceptLight(@CurrentUser Long userId,
                                                    @PathVariable Long id) {
        return ApiResponse.ok(penPalService.acceptLight(userId, id));
    }

    @PostMapping("/lights/{id}/decline")
    public ApiResponse<Void> declineLight(@CurrentUser Long userId, @PathVariable Long id) {
        penPalService.declineLight(userId, id);
        return ApiResponse.ok();
    }

    @GetMapping
    public ApiResponse<Items<PenPalView>> pens(@CurrentUser Long userId) {
        return ApiResponse.ok(penPalService.pens(userId));
    }

    @PostMapping("/{conversationId}/letters")
    public ApiResponse<PenLetterSentView> sendLetter(@CurrentUser Long userId,
                                                     @PathVariable Long conversationId,
                                                     @Valid @RequestBody PenLetterCreateRequest request) {
        return ApiResponse.ok(penPalService.sendLetter(userId, conversationId, request));
    }

    @GetMapping("/{conversationId}/letters")
    public ApiResponse<PenLettersView> letters(@CurrentUser Long userId,
                                               @PathVariable Long conversationId,
                                               @RequestParam(defaultValue = "50") int limit) {
        return ApiResponse.ok(penPalService.letters(userId, conversationId, limit));
    }

    @PostMapping("/letters/{id}/light")
    public ApiResponse<Void> lightLetter(@CurrentUser Long userId, @PathVariable Long id) {
        penPalService.lightLetter(userId, id);
        return ApiResponse.ok();
    }
}
