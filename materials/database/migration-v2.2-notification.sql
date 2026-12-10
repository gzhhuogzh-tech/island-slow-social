-- Island V2.2 增量：回声通知
-- 在 island_v2 库执行一次即可
USE `island_v2`;

CREATE TABLE IF NOT EXISTS `app_notification` (
  `id`             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '通知ID',
  `user_id`        BIGINT UNSIGNED NOT NULL COMMENT '收件人',
  `type_code`      VARCHAR(24)     NOT NULL COMMENT 'wave/fire/collect/review_pass/review_reject',
  `actor_id`       BIGINT UNSIGNED     NULL COMMENT '触发者，系统事件为空',
  `post_id`        BIGINT UNSIGNED     NULL COMMENT '关联内容',
  `title_snapshot` VARCHAR(128)        NULL COMMENT '内容标题快照，内容删除后仍可读',
  `is_read`        TINYINT         NOT NULL DEFAULT 0 COMMENT '0未读 1已读',
  `created_at`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_notify_once` (`user_id`, `type_code`, `actor_id`, `post_id`),
  KEY `idx_notify_user_time` (`user_id`, `is_read`, `created_at`),
  CONSTRAINT `fk_notify_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_notify_actor` FOREIGN KEY (`actor_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_notify_post` FOREIGN KEY (`post_id`) REFERENCES `community_post` (`id`) ON DELETE SET NULL,
  CONSTRAINT `ck_notify_type` CHECK (`type_code` IN ('wave', 'fire', 'collect', 'review_pass', 'review_reject')),
  CONSTRAINT `ck_notify_read` CHECK (`is_read` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='回声通知表';

-- 自检
SELECT COUNT(*) AS notification_table FROM information_schema.tables
 WHERE table_schema = 'island_v2' AND table_name = 'app_notification';
