package com.island.common.auth;

import com.island.common.api.ApiException;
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
 * 解析 Authorization: Bearer，把 userId 放入 request attribute；无效 token 交由 @CurrentUser 统一返回 401。
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
@RequiredArgsConstructor
public class TokenFilter extends OncePerRequestFilter {

    public static final String USER_ID_ATTRIBUTE = "island.auth.userId";
    private static final String BEARER_PREFIX = "Bearer ";

    private final TokenService tokenService;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.regionMatches(true, 0, BEARER_PREFIX, 0, BEARER_PREFIX.length())) {
            String token = header.substring(BEARER_PREFIX.length()).trim();
            try {
                request.setAttribute(USER_ID_ATTRIBUTE, tokenService.parseUserId(token));
            } catch (ApiException ignored) {
                // 未登录/失效：需要登录的接口由 @CurrentUser 解析器抛 401
            }
        }
        filterChain.doFilter(request, response);
    }
}
