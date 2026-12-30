# dsh-better

DeepSeek Harness 插件：跨会话搜索与 Windows 本地路径跳转。
悬停或聚焦显示完整路径，单击在文件资源管理器中查看，`Ctrl + 单击` 用默认应用打开，右键复制完整路径。

纯客户端实现：`index.js` 为空，无工具、无提示词、无 Host 服务、无会话事件。

## 安装

适用于使用 `dsh.client` 与 `settings.section` 的 DeepSeek Harness Web / 桌面客户端，路径识别仅支持 Windows 盘符路径。

1. 在 DeepSeek Harness 的 **Plugins（插件）** 页面选择 **Add plugin**，指向本仓库目录。
2. 也可以手动把它加入当前 profile：在 profile 的 `package.json` 的 `dependencies` 中加入 `"dsh-better": "link:<本仓库绝对路径>"`，并把 `"dsh-better"` 加入 `dsh.profile.bundles`，随后重新加载 profile / 应用。
3. 按 `Cmd/Ctrl + R` 刷新页面。打开 **Settings → DSH Better**，确认开关处于开启状态（默认开启）。

## 跨会话搜索

最近会话和所有搜索分类均隐藏已归档会话。取消归档后自动恢复显示。

点击侧栏品牌右侧的放大镜或按 Ctrl + Shift + K。原来的 Ctrl + K 保持不变。设置里的两个功能可分别开关。

- 空查询按最近更新时间显示会话。输入关键词后可按标题、正文或项目路径筛选。项目名称取自工作目录末级。
- 上下方向键选择，Enter 打开会话，Alt + 1 至 9 快速打开，Esc 关闭。
- 正文调用 DSH 的 sessions.search，覆盖可搜索的用户消息及助手回复。接口最多返回 20 个会话，每个会话一条摘要。点击带摘要的结果时，根据摘要查找原消息，必要时加载更早的历史记录，滚动到消息并短暂高亮。只匹配标题或项目时打开会话。重复内容可能无法唯一区分，找不到时保留已打开的会话。
- 仅在本次面板中显示匹配内容，插件不另存搜索记录。搜索开关使用 dsh.better.search。
- search.test.cjs 在 Chrome 中模拟 DSH 接口测试搜索，生成 search.png。

## 路径跳转

- 识别助手回复中的 Windows 路径（如 `C:\Users\me\project`、`D:/backup`，以及 `file:///C:/...` 形式），显示为带文件 / 文件夹图标的链接。
- 悬停或键盘聚焦时，用提示框显示完整路径。
- 单击：在资源管理器中查看。目录优先经 `open-in-app/open`（`app: "explorer"`）打开，失败时回退到 `openWorkspacePath`（文件带 `action: "reveal"`，用于定位并选中文件）。
- `Ctrl + 单击`：用默认应用打开（`openWorkspacePath({ path })`）。
- 右键单击：把完整路径复制到剪贴板。
- 键盘：`Tab` 聚焦后，`Enter` / `空格` 与单击效果相同。
- 仅处理助手消息（含 `assistant-step` 与 `assistant`），跳过推理过程、用户消息、`pre` 代码块、`compact` 变体与事件 / 过程内联内容，不破坏已有的按钮、链接与行内代码结构。
- 回复流式输出期间暂不处理该消息，输出完成后自动挂载链接。
- 设置页 **Settings → DSH Better** 提供路径跳转开关，开关状态保存在 `localStorage` 的 `dsh.pathLink.enabled`。

## 提示

- 路径识别基于盘符（`X:\…` 或 `X:/…`），相对路径与非 Windows 路径不会处理。
- 打开失败时会提示“无法打开，请检查路径是否存在”；复制成功提示“已复制完整路径”。
- 图标的文件 / 文件夹判断只是按文件名是否含 `.` 做的视觉提示，实际类型由资源管理器决定。

## 开发说明

- `client.js`：浏览器半实现。注册 `settings.section` 设置项，订阅 `ctx.remote.session`，用 `MutationObserver` 扫描助手消息 DOM，用 `data-dpl-*` 属性装饰链接；保留原文本节点以便 React 后续重渲染，卸载时完整还原 DOM。
- `index.js`：空的 Host 入口。
- `cordis.patch.yml`：插入 `better` 入口，用于启用客户端 bundle。
- `package.json`：声明 `dsh.bundle` 与 `dsh.client`（`platform: "web"`、`immediately: true` 及注入点）。
- `test.cjs`：Playwright（系统 Chrome，headless）回归测试，覆盖路径识别、提示框、单击 / `Ctrl + 单击` / 右键调用、流式输出跳过、DOM 清理与还原；运行时会重新生成 `preview.png` 与 `dark.png`。
- `preview.png` / `dark.png`：浅色 / 深色效果截图。

## 测试

测试脚本需要 Playwright 与 Chrome：

```bash
npm i -D playwright
node test.cjs
node search.test.cjs
node navigation.test.cjs
```

预期输出 `PASS`。
