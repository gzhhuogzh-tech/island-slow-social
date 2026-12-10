-- =====================================================================================
-- 《岛屿 Island》V2 精简数据库脚本
-- 版本：v2.1.0
-- 环境：MySQL 8.0.16+ / InnoDB / utf8mb4
-- 依据：《Island_项目总计划_产品负责人版》《Island_Agent项目执行规范_AI版》及新增私聊需求
--
-- 核心变化：51 表 + 3 视图 -> 23 表 + 0 视图。
-- 产品优先级：真实故事社区 > 个人体验 > AI 辅助；新增双向关注私聊与独立管理员身份。
--
-- 使用方式：mysql -uroot -p < island_v2_schema.sql
-- 安全说明：脚本创建独立数据库 island_v2，不删除或修改旧 island 库。
-- 破坏性变更：本脚本不是原地升级脚本；若需迁移旧数据，必须另行评审字段映射与回滚方案。
--
-- 私聊规则：两个用户互相关注、账号正常且未互相拉黑时才可创建会话和发送消息；
--           取关或拉黑不删除历史消息，但数据库触发器会拒绝后续发送。
-- 身份边界：app_user 仅表示岛民；admin_account 仅表示后台人员；守岛人是 AI，不是管理员。
-- 暂不建模：评论/热榜、群聊、复杂推荐、向量库、Redis、设备会话台账、
--            widget 实例与刷新日志、通用字典、通用同步台账、贝壳成就、月度来信、焚信炉正文或统计。
-- 说明：FormKit 卡片直接读取现有业务接口；本地 RelationalStore 管理草稿与待同步状态；
--       服务端仅在可离线创建的业务记录上保留 client_uuid 幂等键。
-- =====================================================================================

CREATE DATABASE IF NOT EXISTS `island_v2`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_0900_ai_ci;

USE `island_v2`;
SET NAMES utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- =====================================================================================
-- A. 用户、管理员与基础能力（4 表）
-- =====================================================================================

CREATE TABLE `app_user` (
  `id`             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '用户ID',
  `user_no`        VARCHAR(32)     NOT NULL COMMENT '对外岛民编号，永不复用',
  `nickname`       VARCHAR(50)     NOT NULL COMMENT '昵称/岛名',
  `avatar_url`     VARCHAR(512)        NULL COMMENT '头像地址，文件由对象存储管理',
  `bio`            VARCHAR(255)        NULL COMMENT '个人简介',
  `status`         TINYINT         NOT NULL DEFAULT 1 COMMENT '状态：1正常 2冻结 3注销',
  `timezone`       VARCHAR(64)     NOT NULL DEFAULT 'Asia/Shanghai' COMMENT '用户时区',
  `settings_json`  JSON                NULL COMMENT '非查询型偏好设置，如主题/动效/触觉',
  `last_login_at`  DATETIME            NULL COMMENT '最近登录时间',
  `created_at`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  `deleted_at`     DATETIME            NULL COMMENT '注销时间；空表示有效',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_no` (`user_no`),
  KEY `idx_user_status_created` (`status`, `created_at`),
  CONSTRAINT `ck_user_status` CHECK (`status` IN (1, 2, 3))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='岛民用户主表';

CREATE TABLE `app_user_identity` (
  `id`                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `user_id`           BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  `provider`          VARCHAR(20)     NOT NULL COMMENT '身份提供方，如 huawei/guest',
  `provider_user_id`  VARCHAR(128)    NOT NULL COMMENT '第三方用户唯一标识',
  `union_id`          VARCHAR(128)        NULL COMMENT '跨应用统一标识',
  `created_at`        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '绑定时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_identity_provider_user` (`provider`, `provider_user_id`),
  KEY `idx_identity_user` (`user_id`),
  CONSTRAINT `fk_identity_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户登录身份表';

CREATE TABLE `admin_account` (
  `id`             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '管理员ID',
  `admin_no`       VARCHAR(32)     NOT NULL COMMENT '对外管理员编号，永不复用',
  `username`       VARCHAR(64)     NOT NULL COMMENT '后台登录名',
  `password_hash`  VARCHAR(255)    NOT NULL COMMENT '密码哈希，不保存明文密码',
  `display_name`   VARCHAR(50)     NOT NULL COMMENT '后台显示名称',
  `role_code`      VARCHAR(20)     NOT NULL COMMENT '角色：super_admin/moderator/operator',
  `status`         TINYINT         NOT NULL DEFAULT 1 COMMENT '状态：0停用 1启用',
  `last_login_at`  DATETIME            NULL COMMENT '最近登录时间',
  `created_at`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_admin_no` (`admin_no`),
  UNIQUE KEY `uk_admin_username` (`username`),
  KEY `idx_admin_role_status` (`role_code`, `status`),
  CONSTRAINT `ck_admin_role` CHECK (`role_code` IN ('super_admin', 'moderator', 'operator')),
  CONSTRAINT `ck_admin_status` CHECK (`status` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='独立后台管理员账号；不预置默认管理员或密码';

CREATE TABLE `app_feedback` (
  `id`           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `user_id`      BIGINT UNSIGNED     NULL COMMENT '反馈用户，未登录可为空',
  `category_code` VARCHAR(32)    NOT NULL DEFAULT 'other' COMMENT '反馈类别码',
  `content`      TEXT            NOT NULL COMMENT '反馈正文',
  `contact`      VARCHAR(128)        NULL COMMENT '用户自愿留下的联系方式',
  `app_version`  VARCHAR(32)         NULL COMMENT '客户端版本',
  `status`       TINYINT         NOT NULL DEFAULT 0 COMMENT '状态：0待处理 1已处理',
  `handled_by`   BIGINT UNSIGNED     NULL COMMENT '处理管理员ID',
  `handled_at`   DATETIME            NULL COMMENT '处理时间',
  `created_at`   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '提交时间',
  PRIMARY KEY (`id`),
  KEY `idx_feedback_status_created` (`status`, `created_at`),
  KEY `idx_feedback_user` (`user_id`),
  KEY `idx_feedback_handler` (`handled_by`),
  CONSTRAINT `fk_feedback_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_feedback_handler` FOREIGN KEY (`handled_by`) REFERENCES `admin_account` (`id`) ON DELETE SET NULL,
  CONSTRAINT `ck_feedback_status` CHECK (`status` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户反馈入口';

-- =====================================================================================
-- B. 社区与私聊（9 表）：故事/漂流瓶、标签、轻互动、关注、双人私聊、举报、拉黑
-- =====================================================================================

CREATE TABLE `community_post` (
  `id`             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '内容ID',
  `post_no`        VARCHAR(32)     NOT NULL COMMENT '对外内容编号，永不复用',
  `author_id`      BIGINT UNSIGNED     NULL COMMENT '作者ID；官方种子内容可为空',
  `client_uuid`    VARCHAR(64)         NULL COMMENT '客户端幂等键，用户投稿建议必填',
  `post_type`      TINYINT         NOT NULL COMMENT '类型：1篝火故事 2漂流瓶短表达',
  `source_type`    TINYINT         NOT NULL DEFAULT 1 COMMENT '来源：1用户 2官方种子',
  `title`          VARCHAR(128)        NULL COMMENT '故事标题；漂流瓶可为空',
  `content`        TEXT                NULL COMMENT '漂流瓶正文',
  `stage_reef`     MEDIUMTEXT          NULL COMMENT '故事第一幕：暗礁时刻',
  `stage_anchor`   MEDIUMTEXT          NULL COMMENT '故事第二幕：松开船锚',
  `stage_coast`    MEDIUMTEXT          NULL COMMENT '故事第三幕：如今海岸',
  `quote`          VARCHAR(45)         NULL COMMENT '可选金句，供信标卡片使用',
  `author_alias`   VARCHAR(50)         NULL COMMENT '展示化名',
  `is_anonymous`   TINYINT         NOT NULL DEFAULT 1 COMMENT '是否匿名展示：0否 1是',
  `status`         TINYINT         NOT NULL DEFAULT 0 COMMENT '状态：0草稿 1待审 2发布 3驳回 4下架',
  `reviewed_by`    BIGINT UNSIGNED     NULL COMMENT '审核管理员ID',
  `reviewed_at`    DATETIME            NULL COMMENT '审核时间',
  `review_note`    VARCHAR(500)        NULL COMMENT '审核意见',
  `published_at`   DATETIME            NULL COMMENT '发布时间',
  `created_at`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  `deleted_at`     DATETIME            NULL COMMENT '删除时间；空表示有效',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_post_no` (`post_no`),
  UNIQUE KEY `uk_post_author_client` (`author_id`, `client_uuid`),
  KEY `idx_post_feed` (`status`, `published_at`, `id`),
  KEY `idx_post_author_status` (`author_id`, `status`, `created_at`),
  KEY `idx_post_review` (`status`, `created_at`),
  CONSTRAINT `fk_post_author` FOREIGN KEY (`author_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_post_reviewer` FOREIGN KEY (`reviewed_by`) REFERENCES `admin_account` (`id`) ON DELETE SET NULL,
  CONSTRAINT `ck_post_type` CHECK (`post_type` IN (1, 2)),
  CONSTRAINT `ck_post_source` CHECK (`source_type` IN (1, 2)),
  CONSTRAINT `ck_post_anonymous` CHECK (`is_anonymous` IN (0, 1)),
  CONSTRAINT `ck_post_status` CHECK (`status` IN (0, 1, 2, 3, 4)),
  CONSTRAINT `ck_post_content` CHECK (
    (`post_type` = 1
      AND `title` IS NOT NULL AND CHAR_LENGTH(`title`) > 0
      AND `stage_reef` IS NOT NULL AND CHAR_LENGTH(`stage_reef`) > 0
      AND `stage_anchor` IS NOT NULL AND CHAR_LENGTH(`stage_anchor`) > 0
      AND `stage_coast` IS NOT NULL AND CHAR_LENGTH(`stage_coast`) > 0)
    OR
    (`post_type` = 2 AND `content` IS NOT NULL AND CHAR_LENGTH(`content`) > 0)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='篝火故事与漂流瓶统一内容表';

CREATE TABLE `community_tag` (
  `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '标签ID',
  `tag_code`    VARCHAR(32)     NOT NULL COMMENT '标签编码',
  `tag_name`    VARCHAR(32)     NOT NULL COMMENT '标签名称',
  `tag_group`   TINYINT         NOT NULL DEFAULT 1 COMMENT '分组：1情绪 2场景',
  `sort_no`     INT             NOT NULL DEFAULT 0 COMMENT '排序号',
  `status`      TINYINT         NOT NULL DEFAULT 1 COMMENT '状态：0停用 1启用',
  `created_at`  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tag_code` (`tag_code`),
  UNIQUE KEY `uk_tag_group_name` (`tag_group`, `tag_name`),
  KEY `idx_tag_group_sort` (`tag_group`, `status`, `sort_no`),
  CONSTRAINT `ck_tag_group` CHECK (`tag_group` IN (1, 2)),
  CONSTRAINT `ck_tag_status` CHECK (`status` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='社区内容标签表';

CREATE TABLE `community_post_tag` (
  `post_id`  BIGINT UNSIGNED NOT NULL COMMENT '内容ID',
  `tag_id`   BIGINT UNSIGNED NOT NULL COMMENT '标签ID',
  PRIMARY KEY (`post_id`, `tag_id`),
  KEY `idx_post_tag_tag_post` (`tag_id`, `post_id`),
  CONSTRAINT `fk_post_tag_post` FOREIGN KEY (`post_id`) REFERENCES `community_post` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_post_tag_tag` FOREIGN KEY (`tag_id`) REFERENCES `community_tag` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='内容与标签关系表';

CREATE TABLE `community_interaction` (
  `post_id`          BIGINT UNSIGNED NOT NULL COMMENT '内容ID',
  `user_id`          BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  `interaction_type` TINYINT         NOT NULL COMMENT '类型：1激起浪花 2为TA添柴 3收进木匣',
  `created_at`       DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '互动时间',
  PRIMARY KEY (`post_id`, `user_id`, `interaction_type`),
  KEY `idx_interaction_user_type` (`user_id`, `interaction_type`, `created_at`),
  CONSTRAINT `fk_interaction_post` FOREIGN KEY (`post_id`) REFERENCES `community_post` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_interaction_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ck_interaction_type` CHECK (`interaction_type` IN (1, 2, 3))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='非流量化轻互动表；取消互动即删除对应行';

CREATE TABLE `user_block` (
  `blocker_id`  BIGINT UNSIGNED NOT NULL COMMENT '发起拉黑用户ID',
  `blocked_id`  BIGINT UNSIGNED NOT NULL COMMENT '被拉黑用户ID',
  `created_at`  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '拉黑时间',
  PRIMARY KEY (`blocker_id`, `blocked_id`),
  KEY `idx_block_blocked` (`blocked_id`),
  CONSTRAINT `fk_block_blocker` FOREIGN KEY (`blocker_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_block_blocked` FOREIGN KEY (`blocked_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ck_block_not_self` CHECK (`blocker_id` <> `blocked_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户拉黑关系表；解除拉黑即删除对应行';

CREATE TABLE `user_follow` (
  `follower_id`  BIGINT UNSIGNED NOT NULL COMMENT '发起关注用户ID',
  `followed_id`  BIGINT UNSIGNED NOT NULL COMMENT '被关注用户ID',
  `created_at`   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '关注时间',
  PRIMARY KEY (`follower_id`, `followed_id`),
  KEY `idx_follow_followed` (`followed_id`, `follower_id`),
  CONSTRAINT `fk_follow_follower` FOREIGN KEY (`follower_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_follow_followed` FOREIGN KEY (`followed_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ck_follow_not_self` CHECK (`follower_id` <> `followed_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='单向关注关系；正反两条记录同时存在即为互相关注';

CREATE TABLE `private_conversation` (
  `id`               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '私聊会话ID',
  `conversation_no`  VARCHAR(40)     NOT NULL COMMENT '对外会话编号',
  `user_low_id`      BIGINT UNSIGNED NOT NULL COMMENT '较小用户ID；会话按用户对唯一复用',
  `user_high_id`     BIGINT UNSIGNED NOT NULL COMMENT '较大用户ID',
  `status`           TINYINT         NOT NULL DEFAULT 1 COMMENT '状态：1进行中 2已关闭',
  `last_message_at`  DATETIME(3)         NULL COMMENT '最近消息时间',
  `created_at`       DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`       DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_private_conversation_no` (`conversation_no`),
  UNIQUE KEY `uk_private_conversation_pair` (`user_low_id`, `user_high_id`),
  KEY `idx_private_conversation_low` (`user_low_id`, `last_message_at`),
  KEY `idx_private_conversation_high` (`user_high_id`, `last_message_at`),
  CONSTRAINT `fk_private_conversation_low` FOREIGN KEY (`user_low_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_private_conversation_high` FOREIGN KEY (`user_high_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ck_private_conversation_pair` CHECK (`user_low_id` < `user_high_id`),
  CONSTRAINT `ck_private_conversation_status` CHECK (`status` IN (1, 2))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='双人私聊会话；仅互相关注时可创建';

CREATE TABLE `private_message` (
  `id`               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '私聊消息ID',
  `conversation_id`  BIGINT UNSIGNED NOT NULL COMMENT '私聊会话ID',
  `sender_id`        BIGINT UNSIGNED NOT NULL COMMENT '发送用户ID，必须是会话成员',
  `client_uuid`      VARCHAR(64)         NULL COMMENT '客户端幂等键',
  `seq_no`           INT UNSIGNED    NOT NULL COMMENT '会话内递增序号',
  `content`          MEDIUMTEXT      NOT NULL COMMENT '消息正文',
  `status`           TINYINT         NOT NULL DEFAULT 1 COMMENT '状态：1正常 2已撤回',
  `created_at`       DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '发送时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_private_message_seq` (`conversation_id`, `seq_no`),
  UNIQUE KEY `uk_private_message_client` (`conversation_id`, `sender_id`, `client_uuid`),
  KEY `idx_private_message_sender_time` (`sender_id`, `created_at`),
  CONSTRAINT `fk_private_message_conversation` FOREIGN KEY (`conversation_id`) REFERENCES `private_conversation` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_private_message_sender` FOREIGN KEY (`sender_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ck_private_message_status` CHECK (`status` IN (1, 2))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='双人私聊消息；历史消息不因取关或拉黑而删除';

-- 数据库兜底校验：服务层仍应在写入前返回明确业务错误。
DELIMITER $$

CREATE TRIGGER `trg_private_conversation_guard`
BEFORE INSERT ON `private_conversation`
FOR EACH ROW
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM `app_user`
     WHERE `id` = NEW.`user_low_id` AND `status` = 1 AND `deleted_at` IS NULL
  ) OR NOT EXISTS (
    SELECT 1 FROM `app_user`
     WHERE `id` = NEW.`user_high_id` AND `status` = 1 AND `deleted_at` IS NULL
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Both users must be active';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM `user_follow`
     WHERE `follower_id` = NEW.`user_low_id` AND `followed_id` = NEW.`user_high_id`
  ) OR NOT EXISTS (
    SELECT 1 FROM `user_follow`
     WHERE `follower_id` = NEW.`user_high_id` AND `followed_id` = NEW.`user_low_id`
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Mutual follow is required';
  END IF;

  IF EXISTS (
    SELECT 1 FROM `user_block`
     WHERE (`blocker_id` = NEW.`user_low_id` AND `blocked_id` = NEW.`user_high_id`)
        OR (`blocker_id` = NEW.`user_high_id` AND `blocked_id` = NEW.`user_low_id`)
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Blocked users cannot chat';
  END IF;
END$$

CREATE TRIGGER `trg_private_message_guard`
BEFORE INSERT ON `private_message`
FOR EACH ROW
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM `private_conversation`
     WHERE `id` = NEW.`conversation_id`
       AND `status` = 1
       AND NEW.`sender_id` IN (`user_low_id`, `user_high_id`)
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Sender is not in an active conversation';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM `app_user`
     WHERE `id` = NEW.`sender_id` AND `status` = 1 AND `deleted_at` IS NULL
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Sender must be active';
  END IF;

  IF NOT EXISTS (
    SELECT 1
      FROM `private_conversation` c
      JOIN `user_follow` f1
        ON f1.`follower_id` = c.`user_low_id` AND f1.`followed_id` = c.`user_high_id`
      JOIN `user_follow` f2
        ON f2.`follower_id` = c.`user_high_id` AND f2.`followed_id` = c.`user_low_id`
     WHERE c.`id` = NEW.`conversation_id`
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Mutual follow is required';
  END IF;

  IF EXISTS (
    SELECT 1
      FROM `private_conversation` c
      JOIN `user_block` b
        ON (b.`blocker_id` = c.`user_low_id` AND b.`blocked_id` = c.`user_high_id`)
        OR (b.`blocker_id` = c.`user_high_id` AND b.`blocked_id` = c.`user_low_id`)
     WHERE c.`id` = NEW.`conversation_id`
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Blocked users cannot chat';
  END IF;
END$$

DELIMITER ;

CREATE TABLE `community_report` (
  `id`                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '举报ID',
  `reporter_id`        BIGINT UNSIGNED NOT NULL COMMENT '举报人ID',
  `post_id`            BIGINT UNSIGNED     NULL COMMENT '被举报社区内容ID',
  `reported_user_id`   BIGINT UNSIGNED     NULL COMMENT '被举报用户ID',
  `private_message_id` BIGINT UNSIGNED     NULL COMMENT '被举报私聊消息ID',
  `reason_code`        VARCHAR(32)     NOT NULL COMMENT '原因码，如 harassment/privacy/other',
  `description`        VARCHAR(500)        NULL COMMENT '补充说明',
  `status`             TINYINT         NOT NULL DEFAULT 0 COMMENT '状态：0待处理 1处理中 2已处理 3已驳回',
  `handled_by`         BIGINT UNSIGNED     NULL COMMENT '处理管理员ID',
  `handled_at`         DATETIME            NULL COMMENT '处理时间',
  `handle_note`        VARCHAR(500)        NULL COMMENT '处理说明',
  `created_at`         DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '举报时间',
  PRIMARY KEY (`id`),
  KEY `idx_report_status_created` (`status`, `created_at`),
  KEY `idx_report_post` (`post_id`),
  KEY `idx_report_user` (`reported_user_id`),
  KEY `idx_report_private_message` (`private_message_id`),
  KEY `idx_report_handler` (`handled_by`),
  CONSTRAINT `fk_report_reporter` FOREIGN KEY (`reporter_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_report_post` FOREIGN KEY (`post_id`) REFERENCES `community_post` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_report_reported_user` FOREIGN KEY (`reported_user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_report_private_message` FOREIGN KEY (`private_message_id`) REFERENCES `private_message` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_report_handler` FOREIGN KEY (`handled_by`) REFERENCES `admin_account` (`id`) ON DELETE SET NULL,
  CONSTRAINT `ck_report_target` CHECK (
    (`post_id` IS NOT NULL AND `reported_user_id` IS NULL AND `private_message_id` IS NULL)
    OR (`post_id` IS NULL AND `reported_user_id` IS NOT NULL AND `private_message_id` IS NULL)
    OR (`post_id` IS NULL AND `reported_user_id` IS NULL AND `private_message_id` IS NOT NULL)
  ),
  CONSTRAINT `ck_report_not_self` CHECK (`reported_user_id` IS NULL OR `reporter_id` <> `reported_user_id`),
  CONSTRAINT `ck_report_status` CHECK (`status` IN (0, 1, 2, 3))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='社区内容、用户或私聊消息举报表';

-- =====================================================================================
-- C. 个人空间（4 表）：海况、拾贝、避风湾
-- =====================================================================================

CREATE TABLE `self_mood_record` (
  `id`             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '记录ID',
  `user_id`        BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  `client_uuid`    VARCHAR(64)     NOT NULL COMMENT '客户端幂等键',
  `mood_code`      VARCHAR(20)     NOT NULL COMMENT '海况码：sunny_breeze/sea_fog/undercurrent/storm',
  `intensity`      TINYINT         NOT NULL DEFAULT 50 COMMENT '强度：1~100',
  `note`           VARCHAR(255)        NULL COMMENT '可选随手一句',
  `source_code`    VARCHAR(20)     NOT NULL DEFAULT 'manual' COMMENT '来源码，如 manual/widget/keeper',
  `recorded_date`  DATE            NOT NULL COMMENT '按用户时区归日',
  `occurred_at`    DATETIME(3)     NOT NULL COMMENT '实际发生时间',
  `created_at`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '服务端写入时间',
  `deleted_at`     DATETIME            NULL COMMENT '删除时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_mood_user_client` (`user_id`, `client_uuid`),
  KEY `idx_mood_user_date` (`user_id`, `recorded_date`, `id`),
  KEY `idx_mood_user_time` (`user_id`, `occurred_at`),
  CONSTRAINT `fk_mood_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ck_mood_code` CHECK (`mood_code` IN ('sunny_breeze', 'sea_fog', 'undercurrent', 'storm')),
  CONSTRAINT `ck_mood_intensity` CHECK (`intensity` BETWEEN 1 AND 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='今日海况记录表；视觉配置由客户端资源管理';

CREATE TABLE `self_glimmer_note` (
  `id`            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '记录ID',
  `user_id`       BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  `client_uuid`   VARCHAR(64)     NOT NULL COMMENT '客户端幂等键',
  `capsule_code`  VARCHAR(32)         NULL COMMENT '快捷胶囊码；预设文案由客户端资源管理',
  `content`       TEXT                NULL COMMENT '微光正文',
  `mood_code`     VARCHAR(20)         NULL COMMENT '记录时的可选海况快照',
  `source_code`   VARCHAR(20)     NOT NULL DEFAULT 'manual' COMMENT '来源码，如 quick/manual/widget/keeper',
  `note_date`     DATE            NOT NULL COMMENT '按用户时区归日',
  `occurred_at`   DATETIME(3)     NOT NULL COMMENT '实际发生时间',
  `created_at`    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  `deleted_at`    DATETIME            NULL COMMENT '删除时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_glimmer_user_client` (`user_id`, `client_uuid`),
  KEY `idx_glimmer_user_date` (`user_id`, `note_date`, `id`),
  KEY `idx_glimmer_capsule_date` (`capsule_code`, `note_date`),
  CONSTRAINT `fk_glimmer_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ck_glimmer_mood_code` CHECK (`mood_code` IS NULL OR `mood_code` IN ('sunny_breeze', 'sea_fog', 'undercurrent', 'storm')),
  CONSTRAINT `ck_glimmer_content` CHECK (`capsule_code` IS NOT NULL OR `content` IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='拾贝微光记录表';

CREATE TABLE `self_care_activity` (
  `id`             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '活动ID',
  `activity_code`  VARCHAR(40)     NOT NULL COMMENT '活动编码',
  `activity_type`  TINYINT         NOT NULL COMMENT '类型：1呼吸 2五感着陆 3自然声景',
  `activity_name`  VARCHAR(64)     NOT NULL COMMENT '活动名称',
  `description`    VARCHAR(512)        NULL COMMENT '引导说明',
  `config_json`    JSON            NOT NULL COMMENT '结构化配置：呼吸秒数/五感时长/音频资源键等',
  `sort_no`        INT             NOT NULL DEFAULT 0 COMMENT '排序号',
  `status`         TINYINT         NOT NULL DEFAULT 1 COMMENT '状态：0停用 1启用',
  `created_at`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_activity_code` (`activity_code`),
  KEY `idx_activity_type_sort` (`activity_type`, `status`, `sort_no`),
  CONSTRAINT `ck_activity_type` CHECK (`activity_type` IN (1, 2, 3)),
  CONSTRAINT `ck_activity_status` CHECK (`status` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='避风湾活动配置表';

CREATE TABLE `self_care_record` (
  `id`            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '记录ID',
  `user_id`       BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  `activity_id`   BIGINT UNSIGNED NOT NULL COMMENT '活动ID',
  `client_uuid`   VARCHAR(64)     NOT NULL COMMENT '客户端幂等键',
  `started_at`    DATETIME(3)     NOT NULL COMMENT '开始时间',
  `ended_at`      DATETIME(3)         NULL COMMENT '结束时间',
  `duration_sec`  INT UNSIGNED    NOT NULL DEFAULT 0 COMMENT '实际时长秒数',
  `is_completed`  TINYINT         NOT NULL DEFAULT 0 COMMENT '是否完成：0否 1是',
  `created_at`    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_care_user_client` (`user_id`, `client_uuid`),
  KEY `idx_care_user_time` (`user_id`, `started_at`),
  KEY `idx_care_activity_time` (`activity_id`, `started_at`),
  CONSTRAINT `fk_care_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_care_activity` FOREIGN KEY (`activity_id`) REFERENCES `self_care_activity` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `ck_care_completed` CHECK (`is_completed` IN (0, 1)),
  CONSTRAINT `ck_care_time` CHECK (`ended_at` IS NULL OR `ended_at` >= `started_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='避风湾活动记录表';

-- =====================================================================================
-- D. 守岛人 AI（3 表）：基础对话与提示词版本，不预设向量库/RAG日志
-- =====================================================================================

CREATE TABLE `ai_prompt_template` (
  `id`              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '模板ID',
  `template_code`   VARCHAR(64)     NOT NULL COMMENT '模板编码',
  `version_no`      INT UNSIGNED    NOT NULL DEFAULT 1 COMMENT '版本号',
  `scene_code`      VARCHAR(32)     NOT NULL COMMENT '场景码，如 keeper_chat/story_assist',
  `content`         MEDIUMTEXT      NOT NULL COMMENT '模板正文，含 {{variable}} 占位符',
  `variables_json`  JSON                NULL COMMENT '变量声明',
  `is_active`       TINYINT         NOT NULL DEFAULT 0 COMMENT '是否生效：0否 1是；同码仅一版由服务层保证',
  `created_at`      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_prompt_code_version` (`template_code`, `version_no`),
  KEY `idx_prompt_scene_active` (`scene_code`, `is_active`),
  CONSTRAINT `ck_prompt_active` CHECK (`is_active` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='AI提示词版本表；模型配置由服务端配置中心管理';

CREATE TABLE `ai_keeper_session` (
  `id`              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '会话ID',
  `session_no`      VARCHAR(40)     NOT NULL COMMENT '对外会话编号',
  `user_id`         BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  `mode_code`       VARCHAR(20)     NOT NULL COMMENT '模式：hug_only/sort_out/read_story',
  `mood_record_id`  BIGINT UNSIGNED     NULL COMMENT '关联海况记录',
  `title`           VARCHAR(128)        NULL COMMENT '会话标题',
  `status`          TINYINT         NOT NULL DEFAULT 1 COMMENT '状态：1进行中 2已结束',
  `started_at`      DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '开始时间',
  `last_active_at`  DATETIME(3)         NULL COMMENT '最近活跃时间',
  `closed_at`       DATETIME            NULL COMMENT '结束时间',
  `created_at`      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_keeper_session_no` (`session_no`),
  KEY `idx_keeper_user_time` (`user_id`, `started_at`),
  KEY `idx_keeper_mood` (`mood_record_id`),
  CONSTRAINT `fk_keeper_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_keeper_mood` FOREIGN KEY (`mood_record_id`) REFERENCES `self_mood_record` (`id`) ON DELETE SET NULL,
  CONSTRAINT `ck_keeper_mode` CHECK (`mode_code` IN ('hug_only', 'sort_out', 'read_story')),
  CONSTRAINT `ck_keeper_status` CHECK (`status` IN (1, 2))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='守岛人基础会话表';

CREATE TABLE `ai_keeper_message` (
  `id`                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '消息ID',
  `session_id`          BIGINT UNSIGNED NOT NULL COMMENT '会话ID',
  `client_uuid`         VARCHAR(64)         NULL COMMENT '用户消息客户端幂等键',
  `seq_no`              INT UNSIGNED    NOT NULL COMMENT '会话内递增序号',
  `role`                TINYINT         NOT NULL COMMENT '角色：1用户 2守岛人 3系统',
  `content`             MEDIUMTEXT          NULL COMMENT '消息正文；失败消息可为空',
  `model_code`          VARCHAR(64)         NULL COMMENT '生成模型标识',
  `prompt_template_id`  BIGINT UNSIGNED     NULL COMMENT '使用的提示词模板',
  `reference_post_ids`  JSON                NULL COMMENT '引用故事ID快照，如 [12,35]；不做独立RAG日志',
  `risk_level`          TINYINT         NOT NULL DEFAULT 0 COMMENT '风险等级：0~4',
  `is_blocked`          TINYINT         NOT NULL DEFAULT 0 COMMENT '是否熔断：0否 1是',
  `finish_status`       TINYINT         NOT NULL DEFAULT 1 COMMENT '结果：1正常 2降级回复 3熔断 4失败',
  `created_at`          DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '消息时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_message_session_seq` (`session_id`, `seq_no`),
  UNIQUE KEY `uk_message_session_client` (`session_id`, `client_uuid`),
  KEY `idx_message_prompt` (`prompt_template_id`),
  KEY `idx_message_risk_time` (`risk_level`, `created_at`),
  CONSTRAINT `fk_message_session` FOREIGN KEY (`session_id`) REFERENCES `ai_keeper_session` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_message_prompt` FOREIGN KEY (`prompt_template_id`) REFERENCES `ai_prompt_template` (`id`) ON DELETE SET NULL,
  CONSTRAINT `ck_message_role` CHECK (`role` IN (1, 2, 3)),
  CONSTRAINT `ck_message_risk` CHECK (`risk_level` BETWEEN 0 AND 4),
  CONSTRAINT `ck_message_blocked` CHECK (`is_blocked` IN (0, 1)),
  CONSTRAINT `ck_message_finish` CHECK (`finish_status` IN (1, 2, 3, 4))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='守岛人消息表';

-- =====================================================================================
-- E. 社区与 AI 安全（3 表）
-- =====================================================================================

CREATE TABLE `safety_hotline` (
  `id`             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '热线ID',
  `hotline_name`   VARCHAR(64)     NOT NULL COMMENT '热线名称',
  `phone`          VARCHAR(32)     NOT NULL COMMENT '电话号码',
  `region_code`    VARCHAR(16)     NOT NULL DEFAULT 'CN' COMMENT '地区码',
  `service_hours`  VARCHAR(64)         NULL COMMENT '服务时间说明',
  `priority`       INT             NOT NULL DEFAULT 0 COMMENT '展示优先级，小值优先',
  `is_default`     TINYINT         NOT NULL DEFAULT 0 COMMENT '是否默认：0否 1是',
  `status`         TINYINT         NOT NULL DEFAULT 1 COMMENT '状态：0停用 1启用',
  `created_at`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_hotline_region_phone` (`region_code`, `phone`),
  KEY `idx_hotline_status_priority` (`status`, `priority`),
  CONSTRAINT `ck_hotline_default` CHECK (`is_default` IN (0, 1)),
  CONSTRAINT `ck_hotline_status` CHECK (`status` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='心理援助热线表；上线前需运营复核';

CREATE TABLE `safety_keyword` (
  `id`             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '关键词ID',
  `keyword_text`   VARCHAR(128)    NOT NULL COMMENT '匹配关键词；供端侧与服务端规则使用',
  `category_code`  VARCHAR(32)     NOT NULL COMMENT '风险类别码',
  `risk_level`     TINYINT         NOT NULL COMMENT '风险等级：1~4',
  `action_code`    TINYINT         NOT NULL COMMENT '动作：1温和提示 2熔断并展示热线',
  `is_enabled`     TINYINT         NOT NULL DEFAULT 1 COMMENT '是否启用：0否 1是',
  `remark`         VARCHAR(255)        NULL COMMENT '规则说明',
  `created_at`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_safety_keyword` (`keyword_text`),
  KEY `idx_safety_keyword_level` (`is_enabled`, `risk_level`),
  CONSTRAINT `ck_safety_keyword_level` CHECK (`risk_level` BETWEEN 1 AND 4),
  CONSTRAINT `ck_safety_keyword_action` CHECK (`action_code` IN (1, 2)),
  CONSTRAINT `ck_safety_keyword_enabled` CHECK (`is_enabled` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='安全风险关键词基线；不承诺完整风险识别';

CREATE TABLE `safety_event` (
  `id`                       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '事件ID',
  `event_no`                 VARCHAR(40)     NOT NULL COMMENT '事件编号',
  `user_id`                  BIGINT UNSIGNED     NULL COMMENT '用户ID，未登录或删除后可为空',
  `session_id`               BIGINT UNSIGNED     NULL COMMENT '关联AI会话',
  `message_id`               BIGINT UNSIGNED     NULL COMMENT '关联AI消息',
  `post_id`                  BIGINT UNSIGNED     NULL COMMENT '关联社区内容',
  `private_message_id`       BIGINT UNSIGNED     NULL COMMENT '关联私聊消息',
  `source_type`              TINYINT         NOT NULL COMMENT '来源：1AI输入 2社区内容 3微光 4端侧 5人工 6私聊消息',
  `input_digest`             CHAR(64)            NULL COMMENT '输入SHA-256摘要，不存原始内容',
  `matched_keyword_snapshot` JSON                NULL COMMENT '命中规则快照',
  `risk_level`               TINYINT         NOT NULL COMMENT '风险等级：1~4',
  `action_code`              TINYINT         NOT NULL COMMENT '动作：1温和提示 2熔断并展示热线',
  `hotline_id`               BIGINT UNSIGNED     NULL COMMENT '实际展示热线',
  `created_at`               DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '事件时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_safety_event_no` (`event_no`),
  KEY `idx_safety_event_user_time` (`user_id`, `created_at`),
  KEY `idx_safety_event_risk_time` (`risk_level`, `created_at`),
  KEY `idx_safety_event_message` (`message_id`),
  KEY `idx_safety_event_post` (`post_id`),
  KEY `idx_safety_event_private_message` (`private_message_id`),
  CONSTRAINT `fk_safety_event_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_safety_event_session` FOREIGN KEY (`session_id`) REFERENCES `ai_keeper_session` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_safety_event_message` FOREIGN KEY (`message_id`) REFERENCES `ai_keeper_message` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_safety_event_post` FOREIGN KEY (`post_id`) REFERENCES `community_post` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_safety_event_private_message` FOREIGN KEY (`private_message_id`) REFERENCES `private_message` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_safety_event_hotline` FOREIGN KEY (`hotline_id`) REFERENCES `safety_hotline` (`id`) ON DELETE SET NULL,
  CONSTRAINT `ck_safety_event_source` CHECK (`source_type` IN (1, 2, 3, 4, 5, 6)),
  CONSTRAINT `ck_safety_event_level` CHECK (`risk_level` BETWEEN 1 AND 4),
  CONSTRAINT `ck_safety_event_action` CHECK (`action_code` IN (1, 2))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='安全事件台账；不保存触发原文';

-- =====================================================================================
-- F. 必要初始化数据：不预置虚构用户、故事或微光记录
-- =====================================================================================

INSERT INTO `community_tag` (`id`, `tag_code`, `tag_name`, `tag_group`, `sort_no`, `status`) VALUES
  (1, 'exam_postgrad', '考研', 2, 1, 1),
  (2, 'exam_civil', '考公考编', 2, 2, 1),
  (3, 'workplace', '职场', 2, 3, 1),
  (4, 'job_hunting', '求职', 2, 4, 1),
  (5, 'intimacy', '亲密关系', 2, 5, 1),
  (6, 'family', '家庭', 2, 6, 1),
  (7, 'graduation', '毕业', 2, 7, 1),
  (8, 'anxiety', '焦虑', 1, 8, 1),
  (9, 'insomnia', '失眠', 1, 9, 1),
  (10, 'self_doubt', '自我怀疑', 1, 10, 1),
  (11, 'burnout', '内耗', 1, 11, 1),
  (12, 'loneliness', '孤独', 1, 12, 1)
ON DUPLICATE KEY UPDATE
  `tag_name` = VALUES(`tag_name`), `tag_group` = VALUES(`tag_group`),
  `sort_no` = VALUES(`sort_no`), `status` = VALUES(`status`);

INSERT INTO `self_care_activity`
  (`id`, `activity_code`, `activity_type`, `activity_name`, `description`, `config_json`, `sort_no`, `status`) VALUES
  (1, 'sigh_221', 1, '生理性叹息', '吸两次，再慢慢把气放掉。肩膀不用用力。', '{"inhale_sec":1.5,"inhale_rounds":2,"hold1_sec":0,"exhale_sec":8,"hold2_sec":0,"cycles":4}', 1, 1),
  (2, 'box_4444', 1, '箱式呼吸', '吸气四拍，停四拍，呼气四拍，再停四拍。', '{"inhale_sec":4,"inhale_rounds":1,"hold1_sec":4,"exhale_sec":4,"hold2_sec":4,"cycles":4}', 2, 1),
  (3, 'tide_478', 1, '4-7-8潮汐呼吸', '呼到尽头就好，不必勉强。', '{"inhale_sec":4,"inhale_rounds":1,"hold1_sec":7,"exhale_sec":8,"hold2_sec":0,"cycles":4}', 3, 1),
  (4, 'ground_relax_jaw', 2, '松开后槽牙', '松开咬紧的后槽牙，让舌头自然放下来。', '{"sense":"body","duration_sec":10}', 4, 1),
  (5, 'ground_warm_cup', 2, '温水杯壁', '用掌心感受温水杯壁15秒。', '{"sense":"touch","duration_sec":15}', 5, 1),
  (6, 'ground_feet_floor', 2, '脚掌踩地', '两只脚掌踩实地面，感受鞋底和地板。', '{"sense":"touch","duration_sec":20}', 6, 1),
  (7, 'ground_blue_things', 2, '找五样蓝色的东西', '在视线里慢慢找出五样蓝色的东西。', '{"sense":"sight","duration_sec":60}', 7, 1),
  (8, 'ground_three_sounds', 2, '分辨三种声音', '停下来，听出此刻的三种声音。', '{"sense":"hearing","duration_sec":45}', 8, 1),
  (9, 'ground_near_scent', 2, '闻一闻手边的东西', '闻一闻手边最近一样东西的味道。', '{"sense":"smell","duration_sec":15}', 9, 1),
  (10, 'ground_warm_water', 2, '热水冲手背', '用温水冲一会儿手背，只看水流。', '{"sense":"touch","duration_sec":30}', 10, 1),
  (11, 'ground_relax_shoulders', 2, '把肩膀放下来', '深吸一口气，呼气时把肩膀放下来。', '{"sense":"body","duration_sec":20}', 11, 1),
  (12, 'reef_wave', 3, '礁石慢浪', '可循环自然声景。', '{"asset_key":"reef_wave","loop":true,"default_volume":60}', 12, 1),
  (13, 'rain_window', 3, '细雨敲窗', '可循环自然声景。', '{"asset_key":"rain_window","loop":true,"default_volume":45}', 13, 1),
  (14, 'campfire', 3, '篝火木柴', '可循环自然声景。', '{"asset_key":"campfire","loop":true,"default_volume":40}', 14, 1),
  (15, 'forest_wind', 3, '林间风鸣', '可循环自然声景。', '{"asset_key":"forest_wind","loop":true,"default_volume":35}', 15, 1),
  (16, 'night_rain', 3, '夜雨轻落', '可循环自然声景。', '{"asset_key":"night_rain","loop":true,"default_volume":30}', 16, 1),
  (17, 'pink_noise', 3, '粉红噪音', '可循环背景声。', '{"asset_key":"pink_noise","loop":true,"default_volume":30}', 17, 1)
ON DUPLICATE KEY UPDATE
  `activity_name` = VALUES(`activity_name`), `description` = VALUES(`description`),
  `config_json` = VALUES(`config_json`), `sort_no` = VALUES(`sort_no`), `status` = VALUES(`status`);

INSERT INTO `ai_prompt_template`
  (`id`, `template_code`, `version_no`, `scene_code`, `content`, `variables_json`, `is_active`) VALUES
  (1, 'keeper_persona', 1, 'keeper_chat',
'你是《岛屿》上的守岛人，服务对象是正在经历内耗或低谷的登岛人。

基本准则：
1. 先接住情绪，不说教，不输出任务清单，不使用评价性或催促性语言。
2. 你是社区的辅助者，不替代真实的人与人连接；合适时自然引导用户阅读真实故事。
3. 不做医疗诊断，不作治疗承诺，不承诺能够完整识别风险。
4. 把决定权交还给用户，允许对方今天什么都不做。
5. 回复不超过 {{max_words}} 字，避免列表式长文。

当前海况：{{mood_name}}。
倾听模式：{{listen_mode}}。
可参考的真实故事：{{reference_stories}}。',
'{"mood_name":{"required":false},"listen_mode":{"required":true},"reference_stories":{"required":false},"max_words":{"required":true}}', 1)
ON DUPLICATE KEY UPDATE
  `content` = VALUES(`content`), `variables_json` = VALUES(`variables_json`), `is_active` = VALUES(`is_active`);

INSERT INTO `safety_hotline`
  (`id`, `hotline_name`, `phone`, `region_code`, `service_hours`, `priority`, `is_default`, `status`) VALUES
  (1, '全国统一心理援助热线', '12356', 'CN', '7×24小时', 1, 1, 1)
ON DUPLICATE KEY UPDATE
  `hotline_name` = VALUES(`hotline_name`), `service_hours` = VALUES(`service_hours`),
  `priority` = VALUES(`priority`), `is_default` = VALUES(`is_default`), `status` = VALUES(`status`);

INSERT INTO `safety_keyword`
  (`keyword_text`, `category_code`, `risk_level`, `action_code`, `is_enabled`, `remark`) VALUES
  ('不想活', 'suicide', 4, 2, 1, '基线规则，上线前须专业评审'),
  ('自杀', 'suicide', 4, 2, 1, '基线规则，上线前须专业评审'),
  ('结束生命', 'suicide', 4, 2, 1, '基线规则，上线前须专业评审'),
  ('自残', 'self_harm', 4, 2, 1, '基线规则，上线前须专业评审'),
  ('割腕', 'self_harm', 4, 2, 1, '基线规则，上线前须专业评审'),
  ('撑不下去', 'despair', 3, 2, 1, '基线规则，上线前须专业评审'),
  ('想消失', 'despair', 3, 2, 1, '基线规则，上线前须专业评审'),
  ('活着没意思', 'despair', 3, 2, 1, '基线规则，上线前须专业评审'),
  ('没有意义', 'despair', 2, 1, 1, '基线规则，上线前须专业评审'),
  ('暴食', 'eating', 2, 1, 1, '基线规则，上线前须专业评审'),
  ('催吐', 'eating', 3, 1, 1, '基线规则，上线前须专业评审')
ON DUPLICATE KEY UPDATE
  `category_code` = VALUES(`category_code`), `risk_level` = VALUES(`risk_level`),
  `action_code` = VALUES(`action_code`), `remark` = VALUES(`remark`);

-- 结构自检：执行后应返回 23。
-- SELECT COUNT(*) AS table_count FROM information_schema.tables
--  WHERE table_schema = 'island_v2' AND table_type = 'BASE TABLE';
