package com.island.user.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * 账号登录凭证。公开资料仍放 app_user，密码相关只在这张表，游客账号可以没有记录。
 */
@Getter
@Setter
@Entity
@Table(name = "app_user_credential")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserCredential {

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Setter(AccessLevel.NONE)
    @Column(name = "user_id", nullable = false, updatable = false)
    private Long userId;

    @Setter(AccessLevel.NONE)
    @Column(name = "login_name", nullable = false, updatable = false, length = 64)
    private String loginName;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(name = "password_salt", nullable = false, length = 64)
    private String passwordSalt;

    @Column(name = "algorithm", nullable = false, length = 24)
    private String algorithm = "PBKDF2-SHA256";

    @Column(name = "iterations", nullable = false)
    private int iterations = 120000;

    @Column(name = "failed_count", nullable = false)
    private int failedCount;

    @Column(name = "locked_until")
    private LocalDateTime lockedUntil;

    @Column(name = "last_login_at")
    private LocalDateTime lastLoginAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public UserCredential(Long userId, String loginName, String passwordHash, String passwordSalt) {
        this.userId = userId;
        this.loginName = loginName;
        this.passwordHash = passwordHash;
        this.passwordSalt = passwordSalt;
    }
}
