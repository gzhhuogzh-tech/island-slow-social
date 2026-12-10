# Island 后端类名清单

> 更新说明：本文件是最初的类名草案，其中并发、软删除和实体映射细节已被 `materials/docs/archive/persistence-review.md` 修正。实际代码以 `backend` 工程为准。

依据：`../database/island_v2_schema.sql` V2.1.0，共 23 张表。

技术假设：

- Java 17+ / Spring Boot 3.x。
- 数据访问层按 Spring Data JPA 命名，使用 `Repository` 后缀。
- 如果实际使用 MyBatis-Plus，只需将全部 `*Repository` 替换为 `*Mapper`，实体、服务和控制器名称不变。
- DTO 统一按用途命名为 `*Request`、`*Response`、`*Result`，不再额外添加 `DTO` 后缀。
- 表连接关系不单独生成 Service 和 Controller，由所属聚合根统一管理。

## 1. 推荐包结构

```text
com.island
├─ common
├─ auth
├─ user
├─ admin
├─ community
│  ├─ post
│  ├─ tag
│  ├─ interaction
│  ├─ relation
│  ├─ chat
│  └─ report
├─ selfcare
├─ keeper
├─ safety
└─ feedback
```

## 2. 数据库表与核心类映射

| 数据表 | 实体 | 数据访问类 | 主要服务 | 控制器 |
|---|---|---|---|---|
| `app_user` | `AppUser` | `AppUserRepository` | `AppUserService` | `UserController` |
| `app_user_identity` | `AppUserIdentity` | `AppUserIdentityRepository` | `UserIdentityService` | `AuthController` |
| `admin_account` | `AdminAccount` | `AdminAccountRepository` | `AdminAuthService`、`AdminAccountService` | `AdminAuthController`、`AdminAccountController` |
| `app_feedback` | `AppFeedback` | `AppFeedbackRepository` | `FeedbackService` | `FeedbackController`、`AdminFeedbackController` |
| `community_post` | `CommunityPost` | `CommunityPostRepository` | `CommunityPostService`、`CommunityFeedService`、`PostReviewService` | `CommunityPostController`、`CommunityFeedController`、`AdminPostReviewController` |
| `community_tag` | `CommunityTag` | `CommunityTagRepository` | `CommunityTagService` | `CommunityTagController`、`AdminTagController` |
| `community_post_tag` | `CommunityPostTag` | `CommunityPostTagRepository` | 无独立服务 | 无独立控制器 |
| `community_interaction` | `CommunityInteraction` | `CommunityInteractionRepository` | `CommunityInteractionService` | `CommunityInteractionController` |
| `user_block` | `UserBlock` | `UserBlockRepository` | `UserBlockService` | `UserBlockController` |
| `user_follow` | `UserFollow` | `UserFollowRepository` | `UserFollowService` | `UserFollowController` |
| `private_conversation` | `PrivateConversation` | `PrivateConversationRepository` | `PrivateConversationService` | `PrivateChatController` |
| `private_message` | `PrivateMessage` | `PrivateMessageRepository` | `PrivateMessageService` | `PrivateChatController` |
| `community_report` | `CommunityReport` | `CommunityReportRepository` | `CommunityReportService`、`ReportHandleService` | `CommunityReportController`、`AdminReportController` |
| `self_mood_record` | `SelfMoodRecord` | `SelfMoodRecordRepository` | `SelfMoodService` | `SelfMoodController` |
| `self_glimmer_note` | `SelfGlimmerNote` | `SelfGlimmerNoteRepository` | `SelfGlimmerService` | `SelfGlimmerController` |
| `self_care_activity` | `SelfCareActivity` | `SelfCareActivityRepository` | `SelfCareActivityService` | `SelfCareController`、`AdminSelfCareActivityController` |
| `self_care_record` | `SelfCareRecord` | `SelfCareRecordRepository` | `SelfCareService` | `SelfCareController` |
| `ai_prompt_template` | `AiPromptTemplate` | `AiPromptTemplateRepository` | `AiPromptTemplateService` | `AdminPromptTemplateController` |
| `ai_keeper_session` | `AiKeeperSession` | `AiKeeperSessionRepository` | `KeeperSessionService` | `KeeperChatController` |
| `ai_keeper_message` | `AiKeeperMessage` | `AiKeeperMessageRepository` | `KeeperMessageService` | `KeeperChatController` |
| `safety_hotline` | `SafetyHotline` | `SafetyHotlineRepository` | `SafetyHotlineService` | `SafetyController`、`AdminSafetyHotlineController` |
| `safety_keyword` | `SafetyKeyword` | `SafetyKeywordRepository` | `SafetyKeywordService`、`ContentSafetyService` | `AdminSafetyKeywordController` |
| `safety_event` | `SafetyEvent` | `SafetyEventRepository` | `SafetyEventService` | `AdminSafetyEventController` |

## 3. 公共与基础类

### 3.1 通用返回与异常

- `ApiResponse<T>`
- `PageResponse<T>`
- `CursorPageResponse<T>`
- `ErrorCode`
- `BusinessException`
- `ValidationException`
- `GlobalExceptionHandler`
- `TraceIdFilter`

### 3.2 基础实体与工具

- `BaseAuditEntity`
- `BizNoGenerator`
- `IdGenerator`
- `CurrentUser`
- `CurrentAdmin`
- `UserContext`
- `AdminContext`
- `JsonUtils`
- `TimeUtils`

### 3.3 登录与权限

- `LoginUser`
- `AuthPrincipal`
- `TokenService`
- `JwtProperties`
- `JwtAuthenticationFilter`
- `CurrentUserArgumentResolver`
- `SecurityConfig`
- `PasswordEncoderConfig`

## 4. 用户、认证与管理员模块

### 4.1 实体与数据访问

- `AppUser`
- `AppUserIdentity`
- `AdminAccount`
- `AppFeedback`
- `AppUserRepository`
- `AppUserIdentityRepository`
- `AdminAccountRepository`
- `AppFeedbackRepository`

### 4.2 服务

- `AuthService`
- `UserIdentityService`
- `TokenService`
- `IdentityProviderClient`
- `AppUserService`
- `AdminAuthService`
- `AdminAccountService`
- `FeedbackService`
- `UserProfileQueryService`

### 4.3 控制器

- `AuthController`
- `UserController`
- `AdminAuthController`
- `AdminAccountController`
- `FeedbackController`
- `AdminFeedbackController`

### 4.4 接口对象

- `LoginRequest`
- `LoginResponse`
- `RefreshTokenRequest`
- `UserProfileResponse`
- `UpdateUserProfileRequest`
- `UserBriefResponse`
- `AdminLoginRequest`
- `AdminLoginResponse`
- `CreateAdminRequest`
- `UpdateAdminRequest`
- `AdminAccountResponse`
- `CreateFeedbackRequest`
- `FeedbackResponse`
- `HandleFeedbackRequest`

### 4.5 枚举

- `UserStatus`
- `AdminRole`
- `AdminStatus`
- `FeedbackStatus`
- `IdentityProviderType`

## 5. 社区内容模块

### 5.1 实体、主键与数据访问

- `CommunityPost`
- `CommunityTag`
- `CommunityPostTag`
- `CommunityPostTagId`
- `CommunityInteraction`
- `CommunityInteractionId`
- `CommunityPostRepository`
- `CommunityTagRepository`
- `CommunityPostTagRepository`
- `CommunityInteractionRepository`

### 5.2 服务

- `CommunityPostService`
- `CommunityFeedService`
- `CommunityPostQueryService`
- `PostReviewService`
- `CommunityTagService`
- `CommunityInteractionService`
- `PostContentValidator`
- `PostPermissionService`

### 5.3 控制器

- `CommunityPostController`
- `CommunityFeedController`
- `CommunityInteractionController`
- `CommunityTagController`
- `AdminPostReviewController`
- `AdminTagController`

### 5.4 接口对象

- `CreateStoryRequest`
- `CreateDriftBottleRequest`
- `UpdatePostRequest`
- `SubmitPostRequest`
- `PostDetailResponse`
- `PostFeedItemResponse`
- `PostSummaryResponse`
- `PostReviewRequest`
- `PostReviewResponse`
- `PostTagResponse`
- `CreateTagRequest`
- `UpdateTagRequest`
- `InteractionRequest`
- `InteractionSummaryResponse`

### 5.5 枚举

- `PostType`
- `PostSourceType`
- `PostStatus`
- `TagGroup`
- `InteractionType`

## 6. 关注、拉黑与私聊模块

### 6.1 实体、主键与数据访问

- `UserFollow`
- `UserFollowId`
- `UserBlock`
- `UserBlockId`
- `PrivateConversation`
- `PrivateMessage`
- `UserFollowRepository`
- `UserBlockRepository`
- `PrivateConversationRepository`
- `PrivateMessageRepository`

### 6.2 服务

- `UserFollowService`
- `UserBlockService`
- `ChatPermissionService`
- `PrivateConversationService`
- `PrivateMessageService`
- `ConversationNoGenerator`
- `PrivateMessageSeqGenerator`

### 6.3 控制器与实时通信

- `UserFollowController`
- `UserBlockController`
- `PrivateChatController`
- `ChatWebSocketHandler`
- `ChatHandshakeInterceptor`
- `ChatSessionRegistry`
- `ChatMessageBroadcaster`

如果第一版采用 REST 拉取消息，可以暂不实现 `ChatWebSocketHandler` 及其配套类。

### 6.4 接口对象

- `FollowUserRequest`
- `FollowStateResponse`
- `FollowUserResponse`
- `BlockUserRequest`
- `BlockedUserResponse`
- `ChatPermissionResult`
- `ConversationSummaryResponse`
- `ConversationDetailResponse`
- `CreateConversationRequest`
- `SendPrivateMessageRequest`
- `PrivateMessageResponse`
- `WithdrawMessageRequest`
- `MessageReadRequest`

### 6.5 异常与枚举

- `ChatPermissionException`
- `ConversationStatus`
- `PrivateMessageStatus`
- `ChatErrorCode`

业务层在创建会话和发送消息前都必须调用 `ChatPermissionService`。数据库触发器只作为最终兜底，不能替代业务错误提示。

## 7. 举报模块

### 7.1 实体与数据访问

- `CommunityReport`
- `CommunityReportRepository`

### 7.2 服务

- `CommunityReportService`
- `ReportHandleService`
- `ReportTargetValidator`

### 7.3 控制器

- `CommunityReportController`
- `AdminReportController`

### 7.4 接口对象

- `CreateReportRequest`
- `ReportResponse`
- `HandleReportRequest`
- `ReportDetailResponse`

### 7.5 枚举

- `ReportReason`
- `ReportStatus`
- `ReportTargetType`

## 8. 个人体验模块

### 8.1 实体与数据访问

- `SelfMoodRecord`
- `SelfGlimmerNote`
- `SelfCareActivity`
- `SelfCareRecord`
- `SelfMoodRecordRepository`
- `SelfGlimmerNoteRepository`
- `SelfCareActivityRepository`
- `SelfCareRecordRepository`

### 8.2 服务

- `SelfMoodService`
- `SelfGlimmerService`
- `SelfCareActivityService`
- `SelfCareService`
- `MoodNameResolver`
- `SelfCareConfigValidator`

### 8.3 控制器

- `SelfMoodController`
- `SelfGlimmerController`
- `SelfCareController`
- `AdminSelfCareActivityController`

### 8.4 接口对象

- `CreateMoodRequest`
- `MoodRecordResponse`
- `MoodTimelineResponse`
- `CreateGlimmerRequest`
- `UpdateGlimmerRequest`
- `GlimmerNoteResponse`
- `GlimmerTimelineResponse`
- `StartSelfCareRequest`
- `FinishSelfCareRequest`
- `SelfCareRecordResponse`
- `SelfCareActivityResponse`
- `CreateSelfCareActivityRequest`
- `UpdateSelfCareActivityRequest`

### 8.5 枚举

- `MoodCode`
- `MoodSource`
- `GlimmerSource`
- `SelfCareType`

## 9. 守岛人 AI 模块

### 9.1 实体与数据访问

- `AiPromptTemplate`
- `AiKeeperSession`
- `AiKeeperMessage`
- `AiPromptTemplateRepository`
- `AiKeeperSessionRepository`
- `AiKeeperMessageRepository`

### 9.2 服务

- `KeeperChatService`
- `KeeperSessionService`
- `KeeperMessageService`
- `KeeperReplyService`
- `KeeperPromptBuilder`
- `KeeperModelClient`
- `KeeperSafetyGuard`
- `KeeperReferenceService`
- `AiPromptTemplateService`

### 9.3 控制器

- `KeeperChatController`
- `AdminPromptTemplateController`

### 9.4 接口对象

- `StartKeeperSessionRequest`
- `KeeperSessionResponse`
- `SendKeeperMessageRequest`
- `KeeperMessageResponse`
- `KeeperReplyResult`
- `PromptTemplateResponse`
- `CreatePromptTemplateRequest`
- `ActivatePromptTemplateRequest`

### 9.5 枚举

- `KeeperMode`
- `KeeperMessageRole`
- `KeeperFinishStatus`

## 10. 安全模块

### 10.1 实体与数据访问

- `SafetyHotline`
- `SafetyKeyword`
- `SafetyEvent`
- `SafetyHotlineRepository`
- `SafetyKeywordRepository`
- `SafetyEventRepository`

### 10.2 服务

- `ContentSafetyService`
- `SafetyKeywordService`
- `SafetyKeywordMatcher`
- `SafetyHotlineService`
- `SafetyEventService`
- `SafetyActionResolver`

### 10.3 控制器

- `SafetyController`
- `AdminSafetyHotlineController`
- `AdminSafetyKeywordController`
- `AdminSafetyEventController`

### 10.4 接口对象

- `SafetyCheckRequest`
- `SafetyCheckResult`
- `SafetyDecision`
- `HotlineResponse`
- `SafetyEventResponse`
- `CreateHotlineRequest`
- `UpdateHotlineRequest`
- `CreateSafetyKeywordRequest`
- `UpdateSafetyKeywordRequest`

### 10.5 枚举

- `RiskLevel`
- `SafetyAction`
- `SafetySourceType`
- `SafetyCategory`

## 11. 建议的枚举落库方式

数据库中的数字编码和字符串编码建议统一映射为 Java 枚举，不要让 Controller 和 Service 传递裸 `int`。

| 枚举 | 对应字段 |
|---|---|
| `PostType` | `community_post.post_type` |
| `PostStatus` | `community_post.status` |
| `UserStatus` | `app_user.status` |
| `AdminRole` | `admin_account.role_code` |
| `InteractionType` | `community_interaction.interaction_type` |
| `ConversationStatus` | `private_conversation.status` |
| `PrivateMessageStatus` | `private_message.status` |
| `ReportStatus` | `community_report.status` |
| `MoodCode` | `self_mood_record.mood_code` |
| `SelfCareType` | `self_care_activity.activity_type` |
| `KeeperMode` | `ai_keeper_session.mode_code` |
| `RiskLevel` | `safety_event.risk_level` |
| `SafetyAction` | `safety_event.action_code` |
| `SafetySourceType` | `safety_event.source_type` |

## 12. 不建议生成的类

以下类没有必要存在，否则会把精简后的结构再次拆碎：

- `CommunityPostTagService`
- `CommunityPostTagController`
- 每个表一个 `*Mapper` 之外的 `*Dao`、`*DaoImpl`
- `UserFollowQueryService`、`UserBlockQueryService` 等只有单条查询的服务
- `PrivateChatRestController` 与 `PrivateChatWsController` 两套重复入口
- 通用 `BaseController`、`BaseServiceImpl` 等没有实际复用价值的继承层

## 13. MyBatis-Plus 命名替换

如果项目最终采用 MyBatis-Plus，按以下规则替换即可：

| JPA 命名 | MyBatis-Plus 命名 |
|---|---|
| `AppUserRepository` | `AppUserMapper` |
| `CommunityPostRepository` | `CommunityPostMapper` |
| `PrivateConversationRepository` | `PrivateConversationMapper` |
| `PrivateMessageRepository` | `PrivateMessageMapper` |
| `SafetyEventRepository` | `SafetyEventMapper` |

Service、Controller、DTO 和枚举名称保持不变。复合主键表仍需保留 `CommunityPostTagId`、`CommunityInteractionId`、`UserFollowId`、`UserBlockId`。
