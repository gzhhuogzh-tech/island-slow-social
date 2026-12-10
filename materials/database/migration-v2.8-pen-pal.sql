-- Island V2.8：笔友信箱
USE `island_v2`;

-- 1) 递灯邀请
CREATE TABLE IF NOT EXISTS `app_pen_light` (
  `id`           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `from_user_id` BIGINT UNSIGNED NOT NULL COMMENT '递灯的人',
  `to_user_id`   BIGINT UNSIGNED NOT NULL COMMENT '被递灯的人',
  `status`       TINYINT         NOT NULL DEFAULT 0 COMMENT '0 待回应 1 已接灯 2 已拒绝',
  `created_at`   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `responded_at` DATETIME            NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_pen_light_pair` (`from_user_id`, `to_user_id`),
  KEY `idx_pen_light_to` (`to_user_id`, `status`, `created_at`),
  CONSTRAINT `fk_pen_light_from` FOREIGN KEY (`from_user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pen_light_to` FOREIGN KEY (`to_user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ck_pen_light_status` CHECK (`status` IN (0, 1, 2)),
  CONSTRAINT `ck_pen_light_self` CHECK (`from_user_id` <> `to_user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='递灯：笔友结缘邀请';

-- 2) 慢信投递字段（只加列，不动旧结构）
ALTER TABLE `private_message`
  ADD COLUMN `deliver_at`    DATETIME(3) NULL COMMENT '慢信送达时间；NULL 视为即时' AFTER `content`,
  ADD COLUMN `read_light_at` DATETIME(3) NULL COMMENT '对方点亮微光的时间' AFTER `deliver_at`,
  ADD COLUMN `notified`      TINYINT     NOT NULL DEFAULT 0 COMMENT '送达通知是否已写' AFTER `read_light_at`,
  ADD KEY `idx_private_message_deliver` (`deliver_at`, `notified`),
  ADD CONSTRAINT `ck_private_message_notified` CHECK (`notified` IN (0, 1));

-- 3) 通知类型约束补 pen_light / pen_letter
ALTER TABLE `app_notification` DROP CHECK `ck_notify_type`;
ALTER TABLE `app_notification` ADD CONSTRAINT `ck_notify_type`
  CHECK (`type_code` IN ('wave', 'fire', 'collect', 'review_pass', 'review_reject',
                         'letter_arrived', 'pen_light', 'pen_letter'));

SELECT CONCAT('表数: ', COUNT(*)) FROM information_schema.tables
 WHERE table_schema = 'island_v2' AND table_type = 'BASE TABLE';
-- 4) 基线 schema 里的两个触发器引用已删除的 user_follow 表（v2.6 删除），
-- 会导致 private_conversation / private_message 插入直接报错。
-- 笔友契约也不需要「双向关注」，直接移除。
DROP TRIGGER IF EXISTS `trg_private_conversation_guard`;
DROP TRIGGER IF EXISTS `trg_private_message_guard`;
