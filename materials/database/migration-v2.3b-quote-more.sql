-- V2.3b：语录补充 + 防重复
USE `island_v2`;

-- 去重（保留最小 id），然后加唯一键，之后可以反复执行
DELETE q1 FROM `app_quote` q1
JOIN `app_quote` q2
  ON q1.`scene_code` = q2.`scene_code`
 AND q1.`content` = q2.`content`
 AND q1.`id` > q2.`id`;

ALTER TABLE `app_quote` ADD UNIQUE KEY `uk_quote_scene_content` (`scene_code`, `content`);

INSERT INTO `app_quote` (`content`, `scene_code`, `sort_no`) VALUES
('还有力气难过，说明你还在乎。', 'home', 9),
('今天不用做对什么。', 'home', 10),
('把窗户开一条缝，风会进来的。', 'home', 11),
('不想说话就不说。', 'home', 12),
('你已经在很努力地活着了。', 'home', 13),
('难过不用理由。', 'cover', 7),
('先上岸，再想别的。', 'cover', 8),
('今天也可以先不勇敢。', 'cover', 9),
('海面看着平静，底下都在动。', 'cover', 10),
('谁都有下沉的时候。', 'cover', 11),
('没关系的，真的。', 'blank', 7),
('想说没说出口的，也值得被记住。', 'blank', 8),
('你的故事不需要结局漂亮。', 'blank', 9),
('写下来不是为了给别人看。', 'blank', 10),
('断掉的句子也是句子。', 'blank', 11),
('肩膀放下来，牙关松开。', 'cove', 6),
('呼气长一点，心跳会慢下来。', 'cove', 7),
('只看眼前这一小片。', 'cove', 8),
('这一刻不用想明天。', 'cove', 9),
('你已经到这儿了，就够了。', 'keeper', 5),
('想说什么都行，包括没想好。', 'keeper', 6),
('我不劝你，我听着。', 'keeper', 7)
ON DUPLICATE KEY UPDATE `sort_no` = VALUES(`sort_no`);

SELECT CONCAT('语录总数: ', COUNT(*)) FROM `app_quote`;
SELECT scene_code, COUNT(*) AS n FROM `app_quote` GROUP BY scene_code;
