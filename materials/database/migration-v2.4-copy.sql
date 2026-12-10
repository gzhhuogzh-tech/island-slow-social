-- Island V2.4：界面文案进库
USE `island_v2`;

CREATE TABLE IF NOT EXISTS `app_copy` (
  `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `copy_key`   VARCHAR(64)     NOT NULL COMMENT '文案键',
  `content`    VARCHAR(500)    NOT NULL COMMENT '文案内容',
  `sort_no`    INT             NOT NULL DEFAULT 0,
  `is_enabled` TINYINT         NOT NULL DEFAULT 1,
  `updated_at` DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_copy_key` (`copy_key`),
  CONSTRAINT `ck_copy_enabled` CHECK (`is_enabled` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='界面文案配置';

INSERT INTO `app_copy` (`copy_key`, `content`, `sort_no`) VALUES
-- 首页问候：按当天海况优先，其次按时段
('greeting.storm', '风雨大的时候，不用硬撑。', 1),
('greeting.undercurrent', '暗流里先别急着游，浮着就好。', 2),
('greeting.sea_fog', '雾里看不清，也是一种海。', 3),
('greeting.sunny_breeze', '今天的海面，看着还不错。', 4),
('greeting.night', '夜里的海，比白天安静。', 5),
('greeting.morning', '早上的风，还带着凉。', 6),
('greeting.day', '今天的光，够照亮脚下就够了。', 7),
-- 避风湾
('cove.hint_breath', '跟着光晕呼吸也可以，闭上眼睛。', 1),
('cove.hint_sense', '五感着陆：随便挑一张，做完就回来。', 2),
('cove.hint_end', '不用做完，随时可以停。', 3),
('cove.hint_start', '准备好了吗', 4),
-- 举报原因
('report.harassment', '让人不舒服的言语', 1),
('report.privacy', '泄露了隐私', 2),
('report.spam', '广告或垃圾内容', 3),
('report.self_harm', '涉及伤害自己', 4),
('report.other', '其他', 5),
-- 空态
('empty.feed', '篝火还没人点。要不要先坐下来？', 1),
('empty.glimmer', '还没捡到贝壳。写一句，就是一枚。', 2),
('empty.notifications', '还没有回声。先去岛上坐坐。', 3),
('empty.mine', '这里还空着。写点什么，会有人看见。', 4),
('empty.search', '没有找到这样的故事。换个词试试。', 5),
('empty.comments', '还没有人说话。说一句也可以。', 6),
-- 错误提示
('error.offline', '海面信号不太好，等会儿再试', 1),
('error.comment', '这句没送到，等会儿再试', 2),
('error.name', '岛名不能空着', 3)
ON DUPLICATE KEY UPDATE `content` = VALUES(`content`), `sort_no` = VALUES(`sort_no`);

SELECT CONCAT('文案条数: ', COUNT(*)) FROM `app_copy`;
