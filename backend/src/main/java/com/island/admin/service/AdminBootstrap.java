package com.island.admin.service;

import com.island.admin.domain.AdminAccount;
import com.island.admin.repository.AdminAccountRepository;
import com.island.user.security.PasswordHasher;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * 首次启动时创建初始管理员（账号密码来自环境变量，落库只保存摘要）。
 * 已有任何管理员时不动，避免覆盖线上账号。
 */
@Component
@RequiredArgsConstructor
public class AdminBootstrap implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final AdminAccountRepository adminRepository;

    @Value("${APP_ADMIN_USERNAME:island}")
    private String username;

    @Value("${APP_ADMIN_PASSWORD:island-admin-2026}")
    private String password;

    @Value("${APP_ADMIN_DISPLAY_NAME:岛主}")
    private String displayName;

    @Override
    public void run(String... args) {
        if (adminRepository.count() > 0) {
            return;
        }
        String name = username == null || username.isBlank() ? "island" : username.trim();
        if (password == null || password.length() < 8) {
            log.warn("APP_ADMIN_PASSWORD 少于 8 位，跳过初始管理员创建");
            return;
        }
        PasswordHasher.Salted salted = PasswordHasher.hash(password);
        AdminAccount admin = new AdminAccount("ISL-A-000001", name, salted.hashBase64(),
                salted.saltBase64(), displayName == null || displayName.isBlank() ? "岛主" : displayName,
                AdminAccount.ROLE_SUPER_ADMIN);
        adminRepository.save(admin);
        log.warn("已创建初始管理员 [{}]（密码来自 APP_ADMIN_PASSWORD，登录后台后请立即修改）", name);
    }
}
