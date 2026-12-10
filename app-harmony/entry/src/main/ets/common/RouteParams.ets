// 模块：基础 · 路由参数（RouteParams）
// 职责：路由参数类型定义
/**
 * 页面间参数：router 的 params 只能是 Object，
 * ArkTS 要求对象字面量有明确类型，因此统一定义成类。
 */
export class HomeParams {
  moodCode: string = '';
}

export class StoryParams {
  id: number = 0;
}

export class ComposeParams {
  from: string = 'feed';
}
