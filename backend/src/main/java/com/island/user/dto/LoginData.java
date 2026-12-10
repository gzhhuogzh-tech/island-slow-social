package com.island.user.dto;

import java.time.OffsetDateTime;

/**
 * 登录/注册统一响应，游客与账号登录共用；registered 用于客户端区分游客态与登录态。
 */
public record LoginData(String token, OffsetDateTime expiresAt, UserView user, boolean registered) {
}
