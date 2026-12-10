-- Island V2.5：图片库
USE `island_v2`;

CREATE TABLE IF NOT EXISTS `app_image` (
  `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `image_key`  VARCHAR(48)     NOT NULL COMMENT '图片键，如 mist_bay',
  `scene_code` VARCHAR(24)     NOT NULL COMMENT 'cover.day / cover.night / home.day / home.night / feed / story / glimmer / cove / keeper / compose',
  `file_name`  VARCHAR(128)    NOT NULL COMMENT '后端 uploads/images 下的文件名',
  `title`      VARCHAR(64)         NULL COMMENT '画面对应的地名，可空',
  `sort_no`    INT             NOT NULL DEFAULT 0,
  `is_enabled` TINYINT         NOT NULL DEFAULT 1,
  `updated_at` DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_image_scene` (`image_key`, `scene_code`),
  KEY `idx_image_scene` (`scene_code`, `is_enabled`, `sort_no`),
  CONSTRAINT `ck_image_enabled` CHECK (`is_enabled` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='场景图片库';

INSERT INTO `app_image` (`image_key`, `scene_code`, `file_name`, `title`, `sort_no`) VALUES
('mist_bay',      'cover.day',    'mist_bay.jpg',      '莫斯坦湾', 1),
('lone_waste',    'cover.night',  'lone_waste.jpg',    '孤星废土', 1),
('mist_bay',      'home.day',     'mist_bay.jpg',      '莫斯坦湾', 1),
('bee_bridge',    'home.night',   'bee_bridge.jpg',    '蜂鸣堡',   1),
('rock_canyon',   'feed',         'rock_canyon.jpg',   '残岩峡谷', 1),
('harbor_dusk',   'story',        'harbor_dusk.jpg',   '艾尔特港', 1),
('wind_field',    'glimmer',      'wind_field.jpg',    '风蚀电场', 1),
('fish_mountain', 'cove',         'fish_mountain.jpg', '鱼腹山',   1),
('frost_post',    'keeper',       'frost_post.jpg',    '霜原驿站', 1),
('ice_field',     'compose',      'ice_field.jpg',     '古雷努田野', 1)
ON DUPLICATE KEY UPDATE `scene_code` = VALUES(`scene_code`), `file_name` = VALUES(`file_name`), `title` = VALUES(`title`);

SELECT CONCAT('图片条数: ', COUNT(*)) FROM `app_image`;
SELECT scene_code, image_key FROM `app_image` ORDER BY scene_code;
