-- Island V2.7：灯塔来信
USE `island_v2`;

CREATE TABLE IF NOT EXISTS `app_letter` (
  `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`     BIGINT UNSIGNED NOT NULL COMMENT '写信人=收信人（只寄给自己）',
  `content`     VARCHAR(2000)   NOT NULL COMMENT '信的内容',
  `deliver_at`  DATETIME        NOT NULL COMMENT '亮灯时间',
  `read_flag`   TINYINT         NOT NULL DEFAULT 0 COMMENT '0 未拆 1 已拆',
  `notified`    TINYINT         NOT NULL DEFAULT 0 COMMENT '到期通知是否已写，防重复',
  `created_at`  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_letter_owner` (`user_id`, `deliver_at`),
  KEY `idx_letter_due` (`deliver_at`, `notified`, `read_flag`),
  CONSTRAINT `ck_letter_read` CHECK (`read_flag` IN (0, 1)),
  CONSTRAINT `ck_letter_notified` CHECK (`notified` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='灯塔来信：寄给未来的自己';

SELECT CONCAT('表数: ', COUNT(*)) FROM information_schema.tables
 WHERE table_schema = 'island_v2' AND table_type = 'BASE TABLE';
-- 通知类型约束补上 letter_arrived。
-- 基线 schema 与 v2.2 里的约束只有 5 种类型，不补这一步，到期通知会被 CHECK 拒绝。
ALTER TABLE `app_notification` DROP CHECK `ck_notify_type`;
ALTER TABLE `app_notification` ADD CONSTRAINT `ck_notify_type`
  CHECK (`type_code` IN ('wave', 'fire', 'collect', 'review_pass', 'review_reject', 'letter_arrived'));
