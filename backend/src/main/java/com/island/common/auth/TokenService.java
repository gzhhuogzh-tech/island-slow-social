package com.island.common.auth;

import com.island.common.api.ApiException;
import com.island.common.api.ErrorCode;
import com.island.common.support.Times;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.Set;

/**
 * 契约 §0.2：base64url(userId.expEpochSec) + "." + hmacSha256Hex(前段, secret)，有效期 7 天。
 * 管理员 token 使用同一密钥、不同前缀（a:管理员ID.exp），与用户 token 不能互相冒用。
 */
@Service
public class TokenService {

    private static final Duration TTL = Duration.ofDays(7);
    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final String DEFAULT_SECRET = "island-dev-secret";
    private static final String ADMIN_PREFIX = "a:";
    /** local 也是开发者本机 profile，同样允许默认密钥。 */
    private static final Set<String> DEVELOPMENT_PROFILES = Set.of("dev", "test", "local");

    private final byte[] secret;

    public TokenService(@Value("${APP_TOKEN_SECRET:island-dev-secret}") String secret,
                        Environment environment) {
        if (DEFAULT_SECRET.equals(secret) && !isDevelopment(environment)) {
            throw new IllegalStateException(
                    "生产环境必须通过 APP_TOKEN_SECRET 设置独立密钥，不能使用默认的 island-dev-secret");
        }
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
    }

    private static boolean isDevelopment(Environment environment) {
        String[] profiles = environment.getActiveProfiles();
        if (profiles.length == 0) {
            return true;
        }
        for (String profile : profiles) {
            if (DEVELOPMENT_PROFILES.contains(profile)) {
                return true;
            }
        }
        return false;
    }

    public IssuedToken issue(Long userId) {
        return issuePayload(String.valueOf(userId));
    }

    public IssuedToken issueAdmin(Long adminId) {
        return issuePayload(ADMIN_PREFIX + adminId);
    }

    private IssuedToken issuePayload(String subject) {
        long expiresEpochSec = OffsetDateTime.now(Times.ZONE).toEpochSecond() + TTL.toSeconds();
        String payload = subject + "." + expiresEpochSec;
        String payloadPart = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        String token = payloadPart + "." + hmacHex(payloadPart);
        OffsetDateTime expiresAt = OffsetDateTime.ofInstant(
                java.time.Instant.ofEpochSecond(expiresEpochSec), Times.ZONE);
        return new IssuedToken(token, expiresAt);
    }

    public Long parseUserId(String token) {
        String payload = verifiedPayload(token);
        int dot = payload.indexOf('.');
        if (dot <= 0) {
            throw new ApiException(ErrorCode.UNAUTHORIZED);
        }
        if (payload.startsWith(ADMIN_PREFIX)) {
            // 管理员 token 不能当用户 token 用
            throw new ApiException(ErrorCode.UNAUTHORIZED);
        }
        try {
            return Long.valueOf(payload.substring(0, dot));
        } catch (NumberFormatException e) {
            throw new ApiException(ErrorCode.UNAUTHORIZED);
        }
    }

    public Long parseAdminId(String token) {
        String payload = verifiedPayload(token);
        if (!payload.startsWith(ADMIN_PREFIX)) {
            throw new ApiException(ErrorCode.UNAUTHORIZED);
        }
        int dot = payload.indexOf('.');
        try {
            return Long.valueOf(payload.substring(ADMIN_PREFIX.length(), dot));
        } catch (NumberFormatException e) {
            throw new ApiException(ErrorCode.UNAUTHORIZED);
        }
    }

    private String verifiedPayload(String token) {
        if (token == null || token.isBlank()) {
            throw new ApiException(ErrorCode.UNAUTHORIZED);
        }
        int separator = token.lastIndexOf('.');
        if (separator <= 0 || separator == token.length() - 1) {
            throw new ApiException(ErrorCode.UNAUTHORIZED);
        }
        String payloadPart = token.substring(0, separator);
        String signature = token.substring(separator + 1);
        if (!MessageDigest.isEqual(hmacHex(payloadPart).getBytes(StandardCharsets.UTF_8),
                signature.getBytes(StandardCharsets.UTF_8))) {
            throw new ApiException(ErrorCode.UNAUTHORIZED);
        }
        String payload;
        try {
            payload = new String(Base64.getUrlDecoder().decode(payloadPart), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException e) {
            throw new ApiException(ErrorCode.UNAUTHORIZED);
        }
        int dot = payload.indexOf('.');
        if (dot <= 0) {
            throw new ApiException(ErrorCode.UNAUTHORIZED);
        }
        try {
            long expiresEpochSec = Long.parseLong(payload.substring(dot + 1));
            if (OffsetDateTime.now(Times.ZONE).toEpochSecond() >= expiresEpochSec) {
                throw new ApiException(ErrorCode.UNAUTHORIZED);
            }
        } catch (NumberFormatException e) {
            throw new ApiException(ErrorCode.UNAUTHORIZED);
        }
        return payload;
    }

    private String hmacHex(String text) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(secret, HMAC_ALGORITHM));
            byte[] raw = mac.doFinal(text.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(raw.length * 2);
            for (byte b : raw) {
                hex.append(Character.forDigit((b >> 4) & 0xF, 16));
                hex.append(Character.forDigit(b & 0xF, 16));
            }
            return hex.toString();
        } catch (Exception e) {
            throw new IllegalStateException("HMAC 计算失败", e);
        }
    }

    public record IssuedToken(String token, OffsetDateTime expiresAt) {
    }
}
