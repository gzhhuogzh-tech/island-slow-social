-- Island：清理开发期测试数据（可重复执行）
-- 适用范围：本机开发库（island_v2）。上线前不要在生产库执行。
-- 保留：seed-demo.sql 的演示内容（8 篇三幕 + 15 条漂流瓶、标签、文案、语录、图片、热线、活动配置）、
--       以及所有注册账号（含手动测试账号 gzhs / xuns，不会误删）。
USE `island_v2`;
SET NAMES utf8mb4;

SELECT '--- 清理前 ---' AS stage;
SELECT
  (SELECT COUNT(*) FROM app_user) AS users,
  (SELECT COUNT(*) FROM app_user_credential) AS accounts,
  (SELECT COUNT(*) FROM community_post WHERE deleted_at IS NULL) AS posts,
  (SELECT COUNT(*) FROM app_post_comment) AS comments,
  (SELECT COUNT(*) FROM self_mood_record) AS moods,
  (SELECT COUNT(*) FROM self_glimmer_note) AS glimmers,
  (SELECT COUNT(*) FROM ai_keeper_session) AS keeper_sessions,
  (SELECT COUNT(*) FROM app_notification) AS notifications;

-- 1. 已知脏数据：id=9012 标题是一串问号（早前客户端编码 bug 写入）
DELETE FROM community_post WHERE id = 9012;

-- 2. 软删除残留（自动化测试写过又下架的内容）
DELETE FROM community_post WHERE deleted_at IS NOT NULL;

-- 3. 测试守岛人会话（AI 时代与接线台联调产生的全部会话与消息）
DELETE FROM ai_keeper_message;
DELETE FROM ai_keeper_session;

-- 4. 测试回声、留言、互动、举报、安全事件
DELETE FROM app_notification;
DELETE FROM app_post_comment;
DELETE FROM community_interaction;
DELETE FROM community_report;
DELETE FROM safety_event;

-- 5. 测试自我记录：海况、拾贝、避风湾记录、灯塔来信、笔友递灯
DELETE FROM self_mood_record;
DELETE FROM self_glimmer_note;
DELETE FROM self_care_record;
DELETE FROM app_letter;
DELETE FROM app_pen_light;

-- 6. 测试私聊会话（消息随会话级联删除）、关注与拉黑
DELETE FROM private_conversation;
DELETE FROM user_follow;
DELETE FROM user_block;

-- 6.5 内容审核联调用的临时安全关键词
DELETE FROM safety_keyword WHERE remark = '内容审核后台联调用，测试后删除';

-- 7. 自动化账号：按登录名前缀识别（web_ / web2_ / webB_ / socialA_ / socialB_ / uiA_ / uiB_ / smoke_）
DELETE FROM app_user WHERE id IN (
  SELECT user_id FROM app_user_credential WHERE
       login_name LIKE 'web\_%'    ESCAPE '\\'
    OR login_name LIKE 'web2\_%'   ESCAPE '\\'
    OR login_name LIKE 'webB\_%'   ESCAPE '\\'
    OR login_name LIKE 'socialA\_%' ESCAPE '\\'
    OR login_name LIKE 'socialB\_%' ESCAPE '\\'
    OR login_name LIKE 'uiA\_%'    ESCAPE '\\'
    OR login_name LIKE 'uiB\_%'    ESCAPE '\\'
    OR login_name LIKE 'socA\_%'    ESCAPE '\\'
    OR login_name LIKE 'socB\_%'    ESCAPE '\\'
    OR login_name LIKE 'chkA\_%'    ESCAPE '\\'
    OR login_name LIKE 'avA\_%'     ESCAPE '\\'
    OR login_name LIKE 'avB\_%'     ESCAPE '\\'
    OR login_name LIKE 'media\_%'   ESCAPE '\\'
    OR login_name LIKE 'dbg%'        ESCAPE '\\'
    OR login_name LIKE 'pA\_%'     ESCAPE '\\'
    OR login_name LIKE 'pB\_%'     ESCAPE '\\'
    OR login_name LIKE 'smoke\_%'  ESCAPE '\\'
);

-- 8. 空游客账号：没有任何凭证，也没有任何内容/关系/记录
DELETE u FROM app_user u
LEFT JOIN app_user_credential c ON c.user_id = u.id
WHERE c.id IS NULL
  AND NOT EXISTS (SELECT 1 FROM community_post p WHERE p.author_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM app_post_comment cm WHERE cm.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM community_interaction i WHERE i.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM community_report r WHERE r.reporter_id = u.id OR r.reported_user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM safety_event e WHERE e.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM self_care_record cr WHERE cr.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM self_glimmer_note g WHERE g.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM self_mood_record m WHERE m.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM app_letter l WHERE l.user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM app_pen_light pl WHERE pl.from_user_id = u.id OR pl.to_user_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM app_notification n WHERE n.user_id = u.id OR n.actor_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM user_block b WHERE b.blocker_id = u.id OR b.blocked_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM user_follow f WHERE f.follower_id = u.id OR f.followed_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM private_conversation c2 WHERE c2.user_low_id = u.id OR c2.user_high_id = u.id)
  AND NOT EXISTS (SELECT 1 FROM private_message pm WHERE pm.sender_id = u.id);

SELECT '--- 清理后 ---' AS stage;
SELECT
  (SELECT COUNT(*) FROM app_user) AS users,
  (SELECT COUNT(*) FROM app_user_credential) AS accounts,
  (SELECT COUNT(*) FROM community_post WHERE deleted_at IS NULL) AS posts,
  (SELECT COUNT(*) FROM app_post_comment) AS comments,
  (SELECT COUNT(*) FROM self_mood_record) AS moods,
  (SELECT COUNT(*) FROM self_glimmer_note) AS glimmers,
  (SELECT COUNT(*) FROM ai_keeper_session) AS keeper_sessions,
  (SELECT COUNT(*) FROM app_notification) AS notifications;
