package com.island.common.rate;

import com.island.common.auth.TokenFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.HandlerMapping;

import java.util.Set;

/** 对写操作与搜索按“用户 + 路由模板”限流；未登录请求使用来源地址。 */
@Component
@RequiredArgsConstructor
public class RateLimitInterceptor implements HandlerInterceptor {

    private static final Set<String> WRITE_METHODS = Set.of("POST", "PUT", "PATCH", "DELETE");

    private final InMemoryRateLimiter rateLimiter;

    @Value("${app.rate-limit.write-per-minute:30}")
    private int writePerMinute;

    @Value("${app.rate-limit.search-per-minute:60}")
    private int searchPerMinute;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        boolean search = "GET".equals(request.getMethod()) && "/api/search".equals(request.getRequestURI());
        if (!search && !WRITE_METHODS.contains(request.getMethod())) {
            return true;
        }
        Object userId = request.getAttribute(TokenFilter.USER_ID_ATTRIBUTE);
        String identity = userId == null ? "ip:" + request.getRemoteAddr() : "user:" + userId;
        Object pattern = request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
        String route = pattern == null ? request.getRequestURI() : pattern.toString();
        rateLimiter.check(identity + "|" + route, search ? searchPerMinute : writePerMinute);
        return true;
    }
}
