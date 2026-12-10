-- Island V2.9：管理员身份 + 守岛人人工接待 + 关注 + 私聊通知
-- 背景：v2.6 曾把 admin_account / user_follow 当作「没有代码使用」的表删掉；
--       现在这两块要真正启用，所以在本迁移里按需重建（字段在旧设计上补了登录安全列）。
USE `island_v2`;

-- ---------------------------------------------------------------------------
-- 1. 后台管理员账号（独立于普通用户，不复用 app_user / app_user_credential）
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `admin_account` (
  `id`            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '管理员ID',
  `admin_no`      VARCHAR(32)     NOT NULL COMMENT '对外管理员编号，永不复用',
  `username`      VARCHAR(64)     NOT NULL COMMENT '后台登录名',
  `password_hash` VARCHAR(255)    NOT NULL COMMENT 'PBKDF2-SHA256 摘要（Base64）',
  `password_salt` VARCHAR(64)     NOT NULL COMMENT '盐（Base64）',
  `iterations`    INT             NOT NULL DEFAULT 120000 COMMENT 'PBKDF2 迭代次数',
  `display_name`  VARCHAR(50)     NOT NULL COMMENT '后台显示名称',
  `role_code`     VARCHAR(20)     NOT NULL DEFAULT 'super_admin' COMMENT '角色：super_admin/moderator/operator',
  `status`        INT             NOT NULL DEFAULT 1 COMMENT '状态：0停用 1启用',
  `failed_count`  INT             NOT NULL DEFAULT 0 COMMENT '连续登录失败次数',
  `locked_until`  DATETIME            NULL COMMENT '锁定截止时间',
  `last_login_at` DATETIME            NULL COMMENT '最近登录时间',
  `created_at`    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_admin_no` (`admin_no`),
  UNIQUE KEY `uk_admin_username` (`username`),
  KEY `idx_admin_role_status` (`role_code`, `status`),
  CONSTRAINT `ck_admin_role` CHECK (`role_code` IN ('super_admin', 'moderator', 'operator')),
  CONSTRAINT `ck_admin_status` CHECK (`status` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='独立后台管理员账号；首次启动由 AdminBootstrap 创建，不预置明文密码';

-- ---------------------------------------------------------------------------
-- 2. 守岛人：AI / 人工 / 待接入 三态 + 接线管理员
-- ---------------------------------------------------------------------------
ALTER TABLE `ai_keeper_session`
  ADD COLUMN `service_mode` INT NOT NULL DEFAULT 1
      COMMENT '接待方式：1 AI 2 人工 3 待接入' AFTER `mode_code`,
  ADD COLUMN `assigned_admin_id` BIGINT UNSIGNED NULL
      COMMENT '接线管理员ID（人工接待时）' AFTER `service_mode`,
  ADD KEY `idx_keeper_service_mode` (`service_mode`, `status`, `last_active_at`);

ALTER TABLE `ai_keeper_message`
  ADD COLUMN `admin_id` BIGINT UNSIGNED NULL
      COMMENT '人工守岛人回复对应的管理员ID；AI/用户消息为空' AFTER `role`;

-- ---------------------------------------------------------------------------
-- 3. 单向关注（正反两条记录同时存在即互相关注）
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `user_follow` (
  `follower_id` BIGINT UNSIGNED NOT NULL COMMENT '发起关注用户ID',
  `followed_id` BIGINT UNSIGNED NOT NULL COMMENT '被关注用户ID',
  `created_at`  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '关注时间',
  PRIMARY KEY (`follower_id`, `followed_id`),
  KEY `idx_follow_followed` (`followed_id`, `follower_id`),
  CONSTRAINT `fk_follow_follower` FOREIGN KEY (`follower_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_follow_followed` FOREIGN KEY (`followed_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ck_follow_not_self` CHECK (`follower_id` <> `followed_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='单向关注关系；正反两条记录同时存在即为互相关注';

-- ---------------------------------------------------------------------------
-- 4. 通知类型扩展：守岛人人工回复 / 私聊来信
-- ---------------------------------------------------------------------------
ALTER TABLE `app_notification` DROP CHECK `ck_notify_type`;
ALTER TABLE `app_notification`
  ADD CONSTRAINT `ck_notify_type` CHECK (`type_code` IN (
    'wave', 'fire', 'collect', 'review_pass', 'review_reject',
    'letter_arrived', 'pen_light', 'pen_letter',
    'keeper_reply', 'private_message'
  ));

SELECT CONCAT('v2.9 完成，现有表数: ', COUNT(*)) FROM information_schema.tables
 WHERE table_schema = 'island_v2' AND table_type = 'BASE TABLE';

