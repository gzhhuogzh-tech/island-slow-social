-- Island V2.3：账号凭证 / 语录库 / 故事留言
USE `island_v2`;

-- 1. 账号凭证（app_user 只放公开资料，密码单独一张表）
CREATE TABLE IF NOT EXISTS `app_user_credential` (
  `id`            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`       BIGINT UNSIGNED NOT NULL COMMENT '对应 app_user',
  `login_name`    VARCHAR(64)     NOT NULL COMMENT '登录名，唯一',
  `password_hash` VARCHAR(255)    NOT NULL,
  `password_salt` VARCHAR(64)     NOT NULL,
  `algorithm`     VARCHAR(24)     NOT NULL DEFAULT 'PBKDF2-SHA256',
  `iterations`    INT             NOT NULL DEFAULT 120000,
  `failed_count`  INT             NOT NULL DEFAULT 0,
  `locked_until`  DATETIME            NULL,
  `last_login_at` DATETIME            NULL,
  `created_at`    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_credential_login` (`login_name`),
  UNIQUE KEY `uk_credential_user` (`user_id`),
  CONSTRAINT `fk_credential_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='账号登录凭证';

-- 2. 语录库：前端不再写死句子
CREATE TABLE IF NOT EXISTS `app_quote` (
  `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `content`    VARCHAR(255)    NOT NULL COMMENT '一句语录',
  `scene_code` VARCHAR(24)     NOT NULL COMMENT 'cover/home/blank/cove/keeper',
  `sort_no`    INT             NOT NULL DEFAULT 0,
  `is_enabled` TINYINT         NOT NULL DEFAULT 1,
  `created_at` DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_quote_scene` (`scene_code`, `is_enabled`, `sort_no`),
  CONSTRAINT `ck_quote_enabled` CHECK (`is_enabled` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='场景语录';

-- 3. 故事留言：平铺，不盖楼，不点赞
CREATE TABLE IF NOT EXISTS `app_post_comment` (
  `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `post_id`     BIGINT UNSIGNED NOT NULL,
  `user_id`     BIGINT UNSIGNED NOT NULL,
  `client_uuid` VARCHAR(64)     NOT NULL COMMENT '客户端幂等键',
  `content`     VARCHAR(500)    NOT NULL,
  `status`      TINYINT         NOT NULL DEFAULT 0 COMMENT '0正常 1已隐藏',
  `created_at`  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_comment_client` (`user_id`, `client_uuid`),
  KEY `idx_comment_post` (`post_id`, `status`, `id`),
  CONSTRAINT `fk_comment_post` FOREIGN KEY (`post_id`) REFERENCES `community_post` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_comment_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ck_comment_status` CHECK (`status` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='故事留言';

-- 4. 语录种子（安静、不说教）
INSERT INTO `app_quote` (`content`, `scene_code`, `sort_no`) VALUES
('允许自己暂时靠岸。', 'cover', 1),
('不必时刻破浪，岛永远为你留着浅滩。', 'cover', 2),
('今天可以什么都不做。', 'cover', 3),
('海不会催你。', 'cover', 4),
('慢一点也没关系。', 'cover', 5),
('先把自己接住。', 'cover', 6),
('不必时刻破浪。', 'home', 1),
('累了就靠岸，岸不会怪你。', 'home', 2),
('今天的光，够照亮脚下就够了。', 'home', 3),
('有人在另一座岛上，也刚停下来。', 'home', 4),
('风大的时候，先收帆。', 'home', 5),
('你不需要解释为什么累。', 'home', 6),
('不用急着好起来。', 'home', 7),
('把今天过完，就已经很了不起。', 'home', 8),
('有些话，说给海听也可以。', 'blank', 1),
('没说完的，留给下次。', 'blank', 2),
('你留下的贝壳，还在发着光。', 'blank', 3),
('不着急，潮水会回来。', 'blank', 4),
('被看见，不一定要被鼓掌。', 'blank', 5),
('认真这件事本身，没有错。', 'blank', 6),
('吸气，四拍。', 'cove', 1),
('呼气，比吸气长一点。', 'cove', 2),
('肩膀放下来。', 'cove', 3),
('先听海，再听自己。', 'cove', 4),
('这一分钟，只属于你。', 'cove', 5),
('岛上一直有人醒着。', 'keeper', 1),
('你可以慢慢说。', 'keeper', 2),
('不说也可以，坐着就行。', 'keeper', 3),
('我在这儿，不着急。', 'keeper', 4)
ON DUPLICATE KEY UPDATE `content` = VALUES(`content`);

SELECT 'credential' AS t, COUNT(*) FROM information_schema.tables WHERE table_schema='island_v2' AND table_name='app_user_credential'
UNION ALL SELECT 'quote', COUNT(*) FROM information_schema.tables WHERE table_schema='island_v2' AND table_name='app_quote'
UNION ALL SELECT 'comment', COUNT(*) FROM information_schema.tables WHERE table_schema='island_v2' AND table_name='app_post_comment'
UNION ALL SELECT 'quote_rows', COUNT(*) FROM `app_quote`;
