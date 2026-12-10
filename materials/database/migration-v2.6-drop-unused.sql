-- Island V2.6：清理没有代码使用的表
-- 只删「没有 Java 实体、也没有代码引用」的表；依赖它们的外键先摘掉。
-- 保留说明：private_conversation / private_message 仍被举报与安全事件外键引用；
--           ai_prompt_template 仍被 ai_keeper_message 引用。它们属于后续功能，先留。
USE `island_v2`;

-- admin_account 目前只被三个外键引用，先摘引用（related 字段本身保留）
ALTER TABLE `community_post` DROP FOREIGN KEY `fk_post_reviewer`;
ALTER TABLE `community_report` DROP FOREIGN KEY `fk_report_handler`;

DROP TABLE IF EXISTS `app_feedback`;
DROP TABLE IF EXISTS `admin_account`;
DROP TABLE IF EXISTS `app_user_identity`;
DROP TABLE IF EXISTS `user_follow`;

SELECT CONCAT('剩余表数: ', COUNT(*)) FROM information_schema.tables
 WHERE table_schema = 'island_v2' AND table_type = 'BASE TABLE';
