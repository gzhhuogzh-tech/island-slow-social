package com.island.user.security;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * 密码摘要：PBKDF2WithHmacSHA256，120000 次迭代、16 字节随机盐，只用 JDK。
 * 盐与摘要都以 Base64 落库，校验时用 MessageDigest.isEqual 做定长比较。
 */
public final class PasswordHasher {

    public static final String ALGORITHM = "PBKDF2-SHA256";
    public static final int ITERATIONS = 120_000;

    private static final String JDK_ALGORITHM = "PBKDF2WithHmacSHA256";
    private static final int SALT_BYTES = 16;
    private static final int KEY_BITS = 256;
    private static final SecureRandom RANDOM = new SecureRandom();

    private PasswordHasher() {
    }

    public static Salted hash(String rawPassword) {
        byte[] salt = new byte[SALT_BYTES];
        RANDOM.nextBytes(salt);
        byte[] hash = pbkdf2(rawPassword, salt, ITERATIONS);
        Base64.Encoder encoder = Base64.getEncoder();
        return new Salted(encoder.encodeToString(salt), encoder.encodeToString(hash));
    }

    public static boolean matches(String rawPassword, String saltBase64, Integer iterations,
                                  String expectedHashBase64) {
        if (rawPassword == null || saltBase64 == null || expectedHashBase64 == null) {
            return false;
        }
        try {
            byte[] salt = Base64.getDecoder().decode(saltBase64);
            byte[] expected = Base64.getDecoder().decode(expectedHashBase64);
            byte[] actual = pbkdf2(rawPassword, salt, iterations == null ? ITERATIONS : iterations);
            return MessageDigest.isEqual(actual, expected);
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private static byte[] pbkdf2(String rawPassword, byte[] salt, int iterations) {
        try {
            PBEKeySpec spec = new PBEKeySpec(rawPassword.toCharArray(), salt, iterations, KEY_BITS);
            return SecretKeyFactory.getInstance(JDK_ALGORITHM).generateSecret(spec).getEncoded();
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("密码摘要计算失败", e);
        }
    }

    public record Salted(String saltBase64, String hashBase64) {
    }
}
