-- Island V2.10：留言支持「回复某一条」
-- 说明：仍保持一层平铺展示：回复只记录被回复的留言 ID，列表里显示「回复 @昵称」。
--       不做多级楼层，避免社区被盖楼刷屏。
USE `island_v2`;

ALTER TABLE `app_post_comment`
  ADD COLUMN `parent_id` BIGINT UNSIGNED NULL
      COMMENT '回复的留言ID；主留言为空' AFTER `post_id`,
  ADD KEY `idx_comment_post_parent` (`post_id`, `parent_id`);

SELECT CONCAT('v2.10 完成，app_post_comment 列数: ', COUNT(*))
  FROM information_schema.columns
 WHERE table_schema = 'island_v2' AND table_name = 'app_post_comment';
