package com.island.common.auth;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * 解析后台管理员 token（a: 前缀），放入 request attribute；普通用户 token 不会被识别为管理员。
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 11)
@RequiredArgsConstructor
public class AdminTokenFilter extends OncePerRequestFilter {

    public static final String ADMIN_ID_ATTRIBUTE = "island.auth.adminId";
    private static final String BEARER_PREFIX = "Bearer ";

    private final TokenService tokenService;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.regionMatches(true, 0, BEARER_PREFIX, 0, BEARER_PREFIX.length())) {
            String token = header.substring(BEARER_PREFIX.length()).trim();
            try {
                request.setAttribute(ADMIN_ID_ATTRIBUTE, tokenService.parseAdminId(token));
            } catch (RuntimeException ignored) {
                // 不是管理员 token：后台接口由 @CurrentAdmin 解析器统一返回 401
            }
        }
        filterChain.doFilter(request, response);
    }
}
