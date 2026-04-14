# Colorlight Processor 模块架构与工作流程

## 1. 项目定位

本项目是一个 Bitfocus Companion 模块，通过 TCP 向 Colorlight 处理器发送 V/Z 协议指令，实现黑屏、冻屏、测试图、亮度、预设、图层信号等控制能力。

---

## 2. 架构分层

### 2.1 接入层（Companion Runtime）
- 文件：`src/index.ts`
- 职责：
  - 作为模块入口与生命周期管理器（`init` / `configUpdated` / `destroy`）
  - 持有全局对象：`config`、`connection`、`state`
  - 注册 actions / feedbacks
  - 提供统一发送入口 `send(data: Buffer)`

### 2.2 配置层（Config + Types）
- 文件：`src/config.ts`、`src/types.ts`
- 职责：
  - 定义默认配置（IP、端口、协议）
  - 生成 Companion 配置面板字段
  - 提供上下文与实体类型定义（`DeviceConfig`、`ActionContext` 等）

### 2.3 指令编排层（Actions）
- 文件：`src/actions/index.ts` 及 `src/actions/*.ts`
- 职责：
  - 将按钮语义转换为设备协议命令
  - 根据 `V-Protocol` / `Z-Protocol` 组包
  - 通过 `context.send(Buffer)` 下发命令

### 2.4 连接层（TCP Transport）
- 文件：`src/connection.ts`
- 职责：
  - 建立、重建和关闭 TCP 连接
  - 监听连接状态变化与设备数据回包
  - 心跳保活
  - 对上层提供发送接口 `send(data)`

### 2.5 状态层（State Cache）
- 文件：`src/state/index.ts`
- 职责：
  - 缓存可反馈状态（如黑屏、冻屏）
  - 状态变化时触发对应反馈刷新

### 2.6 反馈层（Feedbacks）
- 文件：`src/feedbacks/index.ts` 及 `src/feedbacks/*.ts`
- 职责：
  - 读取状态缓存
  - 将状态映射为按钮样式（前景色/背景色）

### 2.7 支撑层（日志与构建）
- 文件：`src/log.ts`、`package.json`、`tsconfig.json`
- 职责：
  - 统一日志输出
  - TypeScript 构建与 Companion 模块打包

---

## 3. 工作流程（端到端）

### 3.1 启动流程
1. Companion 加载入口 `src/index.ts`。
2. 实例化 `CltProcessor`，初始化配置、连接器、状态缓存和日志。
3. 用户提交配置后触发 `configUpdated`：
   - 更新内存配置
   - 打开 TCP 连接
   - 注册 action 定义
   - （当前代码中）feedback 初始化仍为暂时关闭状态

### 3.2 指令下发流程
1. 用户触发按钮 action（例如黑屏、冻屏、图层信号）。
2. Action 读取选项参数（设备 ID、开关状态、协议等）。
3. 根据 V/Z 协议构建命令数组并转为 `Buffer`。
4. 调用 `context.send(Buffer)`。
5. 发送链路：`index.send` -> `connection.send` -> `TCPHelper.send` -> 设备。

### 3.3 连接保活流程
1. 连接状态进入 `InstanceStatus.Ok`。
2. 启动心跳定时器，按协议发送固定保活包。
3. 连接关闭或销毁实例时，停止心跳并释放 socket。

### 3.4 状态反馈流程（目标设计）
1. 设备状态变化（或动作成功）写入 `StateCache`。
2. `StateCache` setter 触发对应 feedback id 刷新。
3. Companion 按钮样式根据反馈规则更新。

---

## 4. 关键模块关系图

```text
Companion UI/Button
       |
       v
   Actions Layer  ----->  Protocol Packet Builder (V/Z)
       |                               |
       +------------ send(Buffer) -----+
                                       v
                                Connection(TCP)
                                       |
                                       v
                               Colorlight Device
                                       |
                             (data/status callback)
                                       |
                                       v
                                State Cache
                                       |
                                       v
                                Feedbacks(UI)
```

---

## 5. 当前实现特点与注意点

- 分层结构清晰，动作和网络层解耦较好。
- 协议逻辑集中在 action 文件，便于按功能扩展命令。
- `layerSignal` 映射数据体量较大，后续可考虑拆分为独立映射文件提高可维护性。
- 当前状态同步与反馈链路未完全闭环，后续建议补齐回包驱动的状态更新机制。

---

## 6. 建议的演进方向

1. 启用 feedback 初始化并补齐状态更新链路。
2. 将关键 action 的发送改为 `await` 并补充失败日志。
3. 增加最小单元测试（状态缓存、组包函数）。
4. 为 `layerSignal` 的映射与选择失败添加显式日志。
5. 补充 lint/typecheck 脚本，完善工程质量门禁。
