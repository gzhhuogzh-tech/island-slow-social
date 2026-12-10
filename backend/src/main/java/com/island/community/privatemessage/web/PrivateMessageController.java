package com.island.community.privatemessage.web;

import com.island.common.api.ApiResponse;
import com.island.common.api.Items;
import com.island.common.auth.CurrentUser;
import com.island.community.privatemessage.dto.ConversationItem;
import com.island.community.privatemessage.dto.CreateConversationRequest;
import com.island.community.privatemessage.dto.PrivateMessageItem;
import com.island.community.privatemessage.dto.SendPrivateMessageRequest;
import com.island.community.privatemessage.service.PrivateMessageService;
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
@RequestMapping("/api/messages")
@RequiredArgsConstructor
public class PrivateMessageController {

    private final PrivateMessageService privateMessageService;

    @PostMapping("/conversations")
    public ApiResponse<ConversationItem> open(@CurrentUser Long userId,
                                             @Valid @RequestBody CreateConversationRequest request) {
        return ApiResponse.ok(privateMessageService.open(userId, request.toUserNo()));
    }

    @GetMapping("/conversations")
    public ApiResponse<Items<ConversationItem>> list(@CurrentUser Long userId) {
        return ApiResponse.ok(Items.of(privateMessageService.list(userId)));
    }

    @GetMapping("/conversations/{id}/messages")
    public ApiResponse<Items<PrivateMessageItem>> messages(
            @CurrentUser Long userId, @PathVariable Long id,
            @RequestParam(defaultValue = "0") int afterSeq) {
        return ApiResponse.ok(Items.of(privateMessageService.messages(userId, id, afterSeq)));
    }

    @PostMapping("/conversations/{id}/messages")
    public ApiResponse<PrivateMessageItem> send(@CurrentUser Long userId, @PathVariable Long id,
                                               @Valid @RequestBody SendPrivateMessageRequest request) {
        return ApiResponse.ok(privateMessageService.send(userId, id, request));
    }
}
