// 模块：基础 · 服务端地址配置（Config）
// 职责：服务端地址探测与配置
/**
 * 运行时配置：后端地址候选。
 * 客户端启动时会依次探测，命中即记住，避免模拟器/真机换环境就要改代码。
 * 1) 10.0.2.2  → DevEco 模拟器访问宿主机
 * 2) 局域网 IP → 真机与电脑同一 Wi-Fi
 * 3) 127.0.0.1 → 仅本机调试（真机上通常无效）
 */
export class Config {
  static readonly BASE_CANDIDATES: string[] = [
    'http://10.0.2.2:8080',        // 模拟器访问宿主机
    'http://192.168.68.215:8080',  // 当前电脑局域网 IP（换网络时改这里）
    'http://127.0.0.1:8080'        // 本机调试
  ];
  static readonly CONNECT_TIMEOUT: number = 4000;
  static readonly READ_TIMEOUT: number = 4000;
}
