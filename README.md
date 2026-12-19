# DSH 对话框宽度插件

一个 [DeepSeek Harness](https://github.com/deepseek-ai)（DSH）客户端插件，为会话对话框提供宽度控制。支持按比例自适应、固定像素宽度、跟随系统默认三种模式。

## 功能

- **自适应**：按当前可用空间占用一个比例（40%–100%），并保证不小于设定的最小宽度。
- **固定**：使用固定像素宽度，内置 720 / 960 / 1200 三档，也可用滑块微调。
- **默认**：跟随系统默认宽度，可继续拖动消息边缘手动调整。
- **自动重排**：宽度一旦改变，消息内容会自动重新排列，输入框及底部各组件随对话框宽度同步适配。

设置保存在浏览器本地存储中，重启后仍然保留。

## 安装

通过 npm 安装到 DSH profile：

```bash
dsh plugin add @krabs-aak/dsh-dialog-width
```

安装后重启 DSH，进入任意会话，点击会话标题栏右侧的宽度按钮即可使用。

## 使用

点击会话标题栏右侧的「对话框宽度」按钮展开设置面板：

| 模式 | 说明 |
|---|---|
| 自适应 | 拖动比例滑块（40%–100%）与最小宽度滑块，宽度随可用空间实时变化 |
| 固定 | 选择 720 / 960 / 1200 三档预设，或用滑块微调 |
| 默认 | 关闭插件接管，回到 DSH 原生宽度行为 |

## 目录结构

```
.
├── client.js          # 客户端逻辑（宽度引擎 + 设置面板）
├── index.js           # 宿主端入口（无副作用）
├── package.json       # 包清单与 dsh.client / dsh.bundle 声明
├── cordis.patch.yml   # 加载器 insert 条目
├── icon.svg           # 插件图标
├── locale/
│   ├── en.json        # 英文元数据
│   └── zh.json        # 中文元数据
└── docs/
    └── DETAIL.md      # 插件详情页文案
```

## 实现要点

- 通过 DSH 的 `conversation.session.header.utilities` 插槽注入宽度按钮。
- 宽度引擎用 `MutationObserver` + `ResizeObserver` 监听对话区挂载与尺寸变化，向对话内容容器写入宿主输入变量 `--dsh-chat-user-width`；宿主样式据此派生 `--dsh-chat-content-width` 与输入框宽度，让内容、输入框和底部组件一并重排。
- 设置面板的可见文案与无障碍名称通过 DSH Client locale 服务注册，随界面语言切换即时生效。
- 设置持久化到 `localStorage`，重启后恢复。

## License

[MIT](./LICENSE)
