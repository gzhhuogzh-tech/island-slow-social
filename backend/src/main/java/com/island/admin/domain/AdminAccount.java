package com.island.admin.domain;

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
 * 后台管理员账号。与普通用户分离：不写 app_user，也不复用用户凭证表。
 */
@Getter
@Setter
@Entity
@Table(name = "admin_account")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AdminAccount {

    public static final String ROLE_SUPER_ADMIN = "super_admin";
    public static final String ROLE_MODERATOR = "moderator";
    public static final String ROLE_OPERATOR = "operator";

    @Id
    @Setter(AccessLevel.NONE)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Column(name = "admin_no", nullable = false, length = 32)
    private String adminNo;

    @Column(name = "username", nullable = false, length = 64)
    private String username;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(name = "password_salt", nullable = false, length = 64)
    private String passwordSalt;

    @Column(name = "iterations", nullable = false)
    private Integer iterations = 120000;

    @Column(name = "display_name", nullable = false, length = 50)
    private String displayName;

    @Column(name = "role_code", nullable = false, length = 20)
    private String roleCode = ROLE_OPERATOR;

    @Column(name = "status", nullable = false)
    private Integer status = 1;

    @Column(name = "failed_count", nullable = false)
    private Integer failedCount = 0;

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

    public AdminAccount(String adminNo, String username, String passwordHash, String passwordSalt,
                        String displayName, String roleCode) {
        this.adminNo = adminNo;
        this.username = username;
        this.passwordHash = passwordHash;
        this.passwordSalt = passwordSalt;
        this.displayName = displayName;
        this.roleCode = roleCode;
    }

    public boolean isEnabled() {
        return status != null && status == 1;
    }

    public void recordSuccess(java.time.LocalDateTime now) {
        this.failedCount = 0;
        this.lockedUntil = null;
        this.lastLoginAt = now;
    }

    public void recordFailure(java.time.LocalDateTime now, int maxFailures,
                              java.time.Duration lockDuration) {
        this.failedCount = (failedCount == null ? 0 : failedCount) + 1;
        if (this.failedCount >= maxFailures) {
            this.lockedUntil = now.plus(lockDuration);
        }
    }

    public void changePassword(String hash, String salt, int iterations) {
        this.passwordHash = hash;
        this.passwordSalt = salt;
        this.iterations = iterations;
        this.failedCount = 0;
        this.lockedUntil = null;
    }
}
