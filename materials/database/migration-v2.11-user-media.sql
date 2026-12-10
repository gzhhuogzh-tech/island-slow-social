-- ============================================================================
-- v2.11 · 用户头像 / 相册 / 隐私
-- 说明：文件存本地磁盘 backend/uploads/user/（头像、相册），数据库只存文件名与隐私档位；
--       profile_visibility / album_visibility：0 公开，1 仅自己。
-- ============================================================================

ALTER TABLE `app_user`
    ADD COLUMN `profile_visibility` INT NOT NULL DEFAULT 0 COMMENT '0 公开 / 1 仅自己' AFTER `bio`,
    ADD COLUMN `album_visibility` INT NOT NULL DEFAULT 0 COMMENT '0 公开 / 1 仅自己' AFTER `profile_visibility`;

CREATE TABLE `user_photo` (
    `id`           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id`      BIGINT UNSIGNED NOT NULL,
    `file_name`    VARCHAR(160)    NOT NULL,
    `content_type` VARCHAR(64)     NOT NULL,
    `sort_order`   INT             NOT NULL DEFAULT 0,
    `created_at`   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `deleted_at`   DATETIME        NULL,
    PRIMARY KEY (`id`),
    KEY `idx_user_photo_user` (`user_id`, `deleted_at`),
    CONSTRAINT `fk_user_photo_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
