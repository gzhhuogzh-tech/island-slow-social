package com.island.admin.dto;

import com.island.admin.domain.AdminAccount;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

/**
 * 管理员登录/资料相关的一组 DTO。
 * 说明：原先 4 个独立文件合并在这里，减少文件数量；对外 JSON 字段完全不变。
 */
public final class AdminAuthViews {

    private AdminAuthViews() {
    }

    public record AdminView(Long id, String adminNo, String username, String displayName,
                            String role) {

        public static AdminView from(AdminAccount admin) {
            return new AdminView(admin.getId(), admin.getAdminNo(), admin.getUsername(),
                    admin.getDisplayName(), admin.getRoleCode());
        }
    }

    public record AdminLoginRequest(
            @NotBlank(message = "username 不能为空") String username,
            @NotBlank(message = "password 不能为空") String password) {
    }

    public record AdminLoginView(String token, OffsetDateTime expiresAt, AdminView admin) {
    }

    public record AdminPasswordChangeRequest(
            @NotBlank(message = "oldPassword 不能为空") String oldPassword,
            @NotBlank(message = "newPassword 不能为空")
            @Size(min = 8, max = 64, message = "新密码长度 8~64") String newPassword) {
    }
}
