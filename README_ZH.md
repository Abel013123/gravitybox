<div align="center">
  <a href="https://github.com/Abel013123/gravitybox">
    <img src="assets/master-1024.png" alt="GravityBox Logo" width="64" height="64" />
  </a>

  <h1>GravityBox（Custom Fork 增强版）— Google Antigravity 2.0 伴侣工具箱</h1>

  <p>
    <strong>基于官方 <a href="https://github.com/Enzoo404/gravitybox">Enzoo404/gravitybox</a>（同步至 v1.4.5+ · 适配 Antigravity 2.43.1）的 macOS 增强分支</strong><br />
    新增 <b>活跃热力图</b> · <b>HUD 内嵌 / 贴合 / 胶囊三种布局</b> · <b>对话区 Markdown 纯 CSS 排版优化</b>
  </p>

  <p>
    <a href="./README.md">English</a> &nbsp;|&nbsp; <b>简体中文</b>
  </p>

  <p>
    <a href="https://github.com/Enzoo404/gravitybox"><img src="https://img.shields.io/badge/上游基准-Enzoo404%2Fgravitybox%20v1.4.5%2B-2563EB?style=flat-square" alt="Upstream Base"></a>
    <a href="#本版新增与改动说明与官方版差异"><img src="https://img.shields.io/badge/版本标识-Custom%20Fork%20增强版-7C3AED?style=flat-square" alt="Custom Fork"></a>
    <a href="#安装与平台"><img src="https://img.shields.io/badge/platform-macOS%20(增强版)%20%C2%B7%20Windows%20(同步上游)-111827?style=flat-square" alt="macOS and Windows"></a>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-10B981?style=flat-square" alt="MIT License"></a>
  </p>

  <p>
    <a href="#本版新增与改动说明与官方版差异">本版改动</a> ·
    <a href="#核心功能">核心功能</a> ·
    <a href="#对话状态栏-hud">对话状态栏 HUD</a> ·
    <a href="#界面预览">界面预览</a> ·
    <a href="#安装与平台">安装与平台</a> ·
    <a href="#安全与隐私">安全与隐私</a> ·
    <a href="#架构与源码构建">源码构建</a>
  </p>
</div>

> [!NOTE]
> **非官方增强分支说明**：本仓库（`Abel013123/gravitybox`）是基于官方仓库 [`Enzoo404/gravitybox`](https://github.com/Enzoo404/gravitybox) 维护的增强版 Fork，已完整同步至上游 `v1.4.5+` 主线（全面适配 Antigravity `2.43.1` 原生中文与新架构）。核心架构与主体功能版权归属 `@Enzoo404` 及上游贡献者。
>
> - **本版新增功能主要面向 macOS 原生端**（Swift 6 / AppKit + SwiftUI + 共享 Node/CDP 运行时）；Windows 客户端保持与上游 `v1.4.5+` 一致。
> - **下方官方 Homebrew / Scoop / Releases 安装的是官方原版**（不含本版扩展功能）；如需使用本版新增能力，请从本仓库源码构建运行。

---

## 本版新增与改动说明（与官方版差异）

<table>
  <thead>
    <tr>
      <th align="left" width="18%">维度</th>
      <th align="left" width="38%">官方原版（<code>Enzoo404/gravitybox</code>）</th>
      <th align="left" width="44%">本增强版（<code>Abel013123/gravitybox</code>）</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><b>活跃热力图</b></td>
      <td>无</td>
      <td><b>用量页 53 周原生 SwiftUI 热力图</b> + <b>菜单栏快速查看 32 周紧凑热力图</b></td>
    </tr>
    <tr>
      <td><b>HUD 布局模式</b></td>
      <td>输入框下方独立三胶囊（<code>胶囊</code>）</td>
      <td>新增 <b><code>内嵌</code>（输入框底栏留白）</b>、<b><code>贴合</code>（无胶囊紧贴底部）</b>、<b><code>胶囊</code></b> 三档热切换与自动安全回退</td>
    </tr>
    <tr>
      <td><b>Markdown 排版优化</b></td>
      <td>仅保留宿主默认对话排版</td>
      <td>新增 <b>对话区 Markdown 纯 CSS 排版优化</b>（隔离世界注入、零改包、关闭 0 残留）</td>
    </tr>
    <tr>
      <td><b>上游基线同步</b></td>
      <td><code>v1.4.5+</code>（适配 Antigravity <code>2.43.1</code>）</td>
      <td><b>完整对齐上游主线</b>（保留全部 SQL 下推、安全加固、原生中文 HUD 与 <code>2.43.1</code> 适配）</td>
    </tr>
  </tbody>
</table>

### 1. 原生活跃热力图（用量页 + 菜单栏快速查看）
- **双入口展示**：在主控制台 **用量** 页新增完整 **53 周** GitHub 风格日历热力图（`native/Pages/InsightsActivityHeatmapView.swift`、`native/Usage/ActivityHeatmapModel.swift`），并在 **菜单栏快速查看** 浮窗同步内置 **32 周**紧凑版热力图（`native/MenuPanelUsageTab.swift`）。
- **丝滑切换与零抖动悬停**：支持 **Tokens / 请求数 / 活跃时长** 三指标切换，统一采用与算力账单一致的 `DesignSegmentedControl` 滑动胶囊动效、预乘 Alpha 色块渐变与 `.numericText()` 数字过渡；内置抗极值 P95 强度分档、当前/最长连续活跃天数统计，悬停单格查看日期与记录时整体布局零跳动。
- **Worker 侧 SQLite 聚合**：新增独立查询模块 `src/usage/worker-heatmap-query.ts`，无缝兼容上游 `v1.4.5` 标准周期 SQL 下推路径与启动缓存（`activityHeatmap`）。

### 2. 对话状态栏 HUD 三种布局模式（内嵌 / 贴合 / 胶囊）
- **内嵌模式（`embedded`）**：直接嵌入 Antigravity 输入框底部工具栏留白区域（发送按钮左侧），减少对话区纵向占用。
- **贴合模式（`docked`）**：保留独立外置隔离节点，去除胶囊边框视觉紧贴输入框底部边缘。
- **胶囊模式（`capsule`）**：完整保留官方原版输入框下方独立三联胶囊样式。
- **防抖与自动回退守卫**（`runtime/hud-layout-mode.js`、`runtime/hud-styles-layout.js`）：当找不到底栏锚点、分栏过窄、会挤压发送按钮或向上 Popover 被裁切时，自动按 `内嵌 → 贴合 → 胶囊` 优雅回退；内置宽度折叠防死循环、失败锁存防 DOM 抖动、纯横向 `ResizeObserver`，并支持在 **设置 → 对话状态栏 HUD** 实时切换。

### 3. 对话区 Markdown 纯 CSS 排版优化（零改包）
- **纯 CSS 隔离世界注入**（`src/md-polish.ts`）：在 **设置** 中提供独立开关（`markdownPolishEnabled`，默认关闭）。全程仅通过 `createElement` + `textContent` 写入单个 `<style id="gb-md-polish">`（零 `innerHTML` / `eval`，支持版本号哈希热更新，关闭后 0 残留清理）。
- **中英文社论阅读节奏**：优化行高（`1.72`）与字距（`0.008em`）、`H1–H4` 标题层级锚线、中文不斜体的渐变引用块与淡出细分割线 `<hr>`。
- **单外框清爽表格**：兼容 Antigravity 各类表格包裹层级，强制仅最外层保留单层细边框（彻底消除双层嵌套框），正文单元格纯透明无灰斑，搭配轻表头底色、等宽数字（`tabular-nums`）与柔和行悬停高亮。
- **代码块与行内代码优化**：浅色模式采用清爽冷瓷白底 + 柔和粘性语言顶栏，深色模式采用低眩光黑曜石底；行内代码改用轻量化半透明细边胶囊。
- **5 色语义 Alert 提示框**：针对 GitHub 风格 `NOTE`、`TIP`、`IMPORTANT`、`WARNING`、`CAUTION` 提供独立的浅色/深色五色调色板。
- **高辨识度任务复选清单**：已完成项展示实心翠绿对勾 + 柔化删除线，待完成项保持空心圆/方框与完整对比度，同时兼容标准 `<input type="checkbox">` 与 Antigravity 原生圆形徽标 / SVG 复选清单。
- **严格宿主 UI 隔离**：仅作用于对话消息与文档（Artifact）Markdown 根节点，显式排除左侧分栏侧边栏（`[data-testid="sidebar-split"] > div:first-child`）、输入框、HUD 自身、终端、Monaco 编辑器与文档顶栏，绝不误伤宿主界面。

---

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/macos/hero-dark.png" />
    <img src="assets/screenshots/macos/hero.png" alt="GravityBox 主控制台与常驻菜单栏浮窗" width="100%" />
  </picture>
  <sub><em>macOS 原生六页主控制台与菜单栏浮窗（Swift 6 / AppKit，深浅色自适应）· Windows x64（Preview）提供覆盖核心能力的 Tauri 2 / React 控制台与托盘浮窗（配置后另支持浏览器 OAuth）</em><br /><a href="#安装与平台">安装方式：Homebrew · Scoop · Releases ↓</a></sub>
</div>

---

## 核心功能

> **100% 本地运行 · 不做 API 反代 · 不篡改 `app.asar` · 不劫持 OAuth · 零遥测**

**GravityBox** 面向官方正式版 **Google Antigravity**，通过 **对话框 HUD**、**菜单栏 / 托盘浮窗**（`⌘1/2/3`）与 **六页桌面主控制台**（总览、账号、用量、洞察、设置、关于）协同运行，零改包提供实时遥测、双语自身界面、配额与费用分析、安全切号与免 TUN 代理。

### 为什么选择零侵入方案

<table>
  <thead>
    <tr>
      <th align="left" width="13%">维度</th>
      <th align="left" width="42%">传统做法</th>
      <th align="left" width="45%">GravityBox</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><b>应用包</b></td>
      <td>解包或改写 <code>app.asar</code>（官方升级即失效/需重签）</td>
      <td><b>本机回环 CDP 隔离世界</b> — 官方包零修改</td>
    </tr>
    <tr>
      <td><b>配额风控</b></td>
      <td>云端接口轮询或协议反代存在风控隐患</td>
      <td><b>仅读本机/SSH <code>language_server</code></b> +「仅手动」零后台刷新</td>
    </tr>
    <tr>
      <td><b>集成形态</b></td>
      <td>切号、配额、用量、代理与 HUD 分散维护</td>
      <td><b>单个原生应用</b>（macOS Swift 6 / Windows Tauri 2）一站覆盖</td>
    </tr>
  </tbody>
</table>

<table>
  <thead>
    <tr>
      <th align="left" width="16%">核心功能</th>
      <th align="left" width="84%">能力亮点</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><b>对话 HUD</b></td>
      <td>输入框下方原生主题三联遥测条（兼容 BTW 侧边分栏）：轮次耗时、<code>tok/s</code>、累计 Token、KV 缓存命中率、自动压缩次数与上下文水位；中英双语自适应，全程隔离世界注入、零修改官方应用包。</td>
    </tr>
    <tr>
      <td><b>双周期配额</b></td>
      <td>仅从运行中本机/SSH <code>language_server</code> 读 <b>5 小时</b>、<b>每周</b>与高阶池（无云端轮询），支持 <b>「仅手动」零后台刷新</b> 与低配额推荐。</td>
    </tr>
    <tr>
      <td><b>切号与脱敏</b></td>
      <td>一键捕获会话、JSON 批量导入导出、本机第三方凭据扫描（<code>#51</code>；Windows 配置后另支持浏览器 OAuth）、同源 <code>agy</code> CLI 同步、<code>⇧⌘M</code> / <code>Ctrl+Shift+M</code> 一键脱敏，以及四阶段原子切号（含删号快照清理与失败重试）和护窗安全重启。</td>
    </tr>
    <tr>
      <td><b>费用与速率</b></td>
      <td>只读投影写入单表统一 SQLite <code>v3</code> 账本（含桌面端与同源 <code>agy</code> CLI，<code>#49</code>；无新写入时零唤醒 Worker 秒出摘要），核算等效 API 费用（可选定价同步）、加权 <code>tok/s</code>、<b>「按模型｜按思考档」</b>、<b>5h / 本周配额周期</b>筛选、<b>100% 满额等效估算</b>、自然日历预设与 JSON/CSV 请求明细导出（<code>#35</code>）。</td>
    </tr>
    <tr>
      <td><b>洞察与年度回顾</b></td>
      <td>第 6 页「洞察」含 8 张 Zero-PII Bento 卡（<b>开发画像</b>、<b>模型偏好</b>、<b>算力账单</b>、<b>缓存效率</b>、<b>额度价值</b>、<b>编码节律</b>、<b>会话深度与单轮耗时</b>、<b>生成速度</b>）、详情弹窗与统一分享（离线 PNG / 剪贴板），以及本地 Orbit <b>年度回顾</b> 3:4 纵向画廊与 6 幕全景长卷。</td>
    </tr>
    <tr>
      <td><b>免 TUN 代理</b></td>
      <td>关闭 / 跟随系统 / 手动 <code>http(s)://</code> 代理（含 Shell 覆盖检测）；白名单缓存移入 macOS 废纸篓 / Windows 回收站（Windows 回收站不可用时回退至应用内 <code>maintenance-trash</code> 支持一键还原）。</td>
    </tr>
    <tr>
      <td><b>SSH 远程</b></td>
      <td>经本机 CDP 适配 <code>2.33.0+</code> SSH 远端窗口（不调外部 <code>ssh</code>），提供双语 HUD、<code>本机 / SSH: &lt;host&gt;</code> 配额与增量合账。</td>
    </tr>
  </tbody>
</table>

---

## 对话状态栏 (HUD)

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/hud/hud-dark.png" />
    <img src="assets/screenshots/hud/hud.png" alt="IDE 对话状态栏与向上展开卡片" width="94%" />
  </picture>
</div>

<br />

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/hud/hud-capsules-dark.png" />
    <img src="assets/screenshots/hud/hud-capsules.png" alt="IDE 输入框下方三枚常驻 HUD 胶囊特写" width="82%" />
  </picture>
</div>

| 位置 | 示例读数 | 说明 |
| :--- | :--- | :--- |
| **1. 对话与速度** | 灰 / 实心蓝 / 呼吸蓝 + `3 轮 · 本轮 18s · 90 tok/s · 2` | 前台状态（空闲/后台、思考/输出、工具调用）、轮次、本轮耗时、吐字速度与并行子智能体数。 |
| **2. Token 与缓存** | `58.6M tok · 缓存命中 97%` | 会话（含子智能体）累计 Token 与缓存复用比例。 |
| **3. 上下文水位** | 压缩徽章 (`1`/`2`/`3+`) + `Hydrogen` + 进度条 (`66%`) | 压缩 `≥ 1` 次显示徽章；当前模型简称与上下文水位（`~` 表示按参考上限估算）。 |

悬停或点击任意胶囊向上展开明细卡片（`Esc` 或点击空白收起）：

<table>
  <tr>
    <td width="33.3%" align="center">
      <b>对话统计</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/hud/hud-card-session-dark.png" />
        <img src="assets/screenshots/hud/hud-card-session.png" alt="对话统计明细卡片" width="100%" />
      </picture>
    </td>
    <td width="33.3%" align="center">
      <b>Token 用量</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/hud/hud-card-tokens-dark.png" />
        <img src="assets/screenshots/hud/hud-card-tokens.png" alt="Token 用量明细卡片" width="100%" />
      </picture>
    </td>
    <td width="33.3%" align="center">
      <b>当前上下文</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/hud/hud-card-context-dark.png" />
        <img src="assets/screenshots/hud/hud-card-context.png" alt="当前上下文与曾用模型上下文卡片" width="100%" />
      </picture>
    </td>
  </tr>
</table>

<details>
<summary>卡片指标补充与编排器上下文追踪</summary>

- **对话统计**：模型与合并重叠后的工具耗时、全局/最近一步 TTFT 与 TPS、子智能体步数。
- **Token 用量**：未缓存输入、缓存读取/写入与输出（支持时拆分 `思维链 / 回复`）、步级锁定等效 API 费用（含未定价模型标 `≥ $X`）与缓存节省。
- **当前上下文**：单行标题 + 角色胶囊（`规划` / `执行`）、双色进度条（缓存 vs. 新增）、本步缓存复用、压缩次数、本步输出、历史峰值及统一 **曾用模型上下文**（跨截断保留编排器角色）。

</details>

---

## 界面预览

> *截图摄于已验收 macOS 原生端（Swift 6 / AppKit）。Windows x64 (Preview) 提供 Tauri 2 / React 19 六页控制台（总览 · 账号 · 用量 · 洞察 · 设置 · 关于）与托盘面板（各版本验收状态见 [`CHANGELOG.md`](./CHANGELOG.md)）。*

<table>
  <tr>
    <td width="50%" align="center">
      <b>总览</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/macos/dark-overview.png" />
        <img src="assets/screenshots/macos/overview.png" alt="GravityBox 总览看板" width="100%" />
      </picture>
    </td>
    <td width="50%" align="center">
      <b>账号</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/macos/dark-accounts.png" />
        <img src="assets/screenshots/macos/accounts.png" alt="GravityBox 账号管理" width="100%" />
      </picture>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>用量与费用</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/macos/dark-usage.png" />
        <img src="assets/screenshots/macos/usage.png" alt="GravityBox 用量明细" width="100%" />
      </picture>
    </td>
    <td width="50%" align="center">
      <b>洞察</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/macos/dark-insights.png" />
        <img src="assets/screenshots/macos/insights.png" alt="GravityBox 洞察" width="100%" />
      </picture>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>设置</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/macos/dark-settings.png" />
        <img src="assets/screenshots/macos/settings.png" alt="GravityBox 偏好设置" width="100%" />
      </picture>
    </td>
    <td width="50%" align="center">
      <b>关于与更新</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/macos/dark-about.png" />
        <img src="assets/screenshots/macos/about.png" alt="关于与更新" width="100%" />
      </picture>
    </td>
  </tr>
</table>

<details>
<summary>展开更多截图：常驻菜单栏浮窗、存储与维护</summary>
<br />
<table>
  <tr>
    <td width="33.3%" align="center">
      <b>菜单栏 · 用量</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/macos/dark-menubar.png" />
        <img src="assets/screenshots/macos/menubar.png" alt="菜单栏用量浮窗" width="100%" />
      </picture>
    </td>
    <td width="33.3%" align="center">
      <b>菜单栏 · 配额</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/macos/dark-menubar-quota.png" />
        <img src="assets/screenshots/macos/menubar-quota.png" alt="菜单栏配额浮窗" width="100%" />
      </picture>
    </td>
    <td width="33.3%" align="center">
      <b>菜单栏 · 账号</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/macos/dark-menubar-accounts.png" />
        <img src="assets/screenshots/macos/menubar-accounts.png" alt="菜单栏账号浮窗" width="100%" />
      </picture>
    </td>
  </tr>
  <tr>
    <td colspan="3" align="center">
      <b>存储与维护（废纸篓清理与原位还原）</b><br /><br />
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/macos/dark-maintenance.png" />
        <img src="assets/screenshots/macos/maintenance.png" alt="存储与维护弹窗" width="68%" />
      </picture>
    </td>
  </tr>
</table>
</details>

---

## 安装与平台

需官方正式版 **Antigravity**（已验证 `2.23.0`–`2.43.1`，更新的版本会尝试自适应回退，但不代表已验证；Windows 状态见 [`CHANGELOG.md`](./CHANGELOG.md)）。

> [!IMPORTANT]
> **安装本增强版（macOS）**：请克隆本仓库从源码运行或打包（`git clone https://github.com/Abel013123/gravitybox.git && cd gravitybox && npm ci && npm run dev:mac` 或 `npm run package:mac`）。下方 Homebrew、Scoop 与 Releases 链接对应的是 **官方上游原版** `Enzoo404/gravitybox`（不含本版扩展功能）。

**官方上游版 — macOS 14+ (Apple Silicon)** — Homebrew（或 [上游 Releases](https://github.com/Enzoo404/gravitybox/releases/latest) `arm64.dmg`；首次运行前放行 Gatekeeper）：
```bash
brew install --cask enzoo404/tap/gravitybox
xattr -cr /Applications/GravityBox.app
```

**Windows 10/11 (x64 · Preview)** — Scoop（或 [Releases](https://github.com/Enzoo404/gravitybox/releases/latest) `-setup.exe` / `.zip`；需 WebView2）：
```powershell
scoop bucket add enzoo404 https://github.com/Enzoo404/scoop-bucket
scoop install gravitybox
```

<details>
<summary>备选方式：PowerShell 安装脚本与 SmartScreen 放行说明</summary>

如需先审阅再执行，可下载 [`tools/install-win.ps1`](https://github.com/Enzoo404/gravitybox/blob/main/tools/install-win.ps1) 或从 [Releases](https://github.com/Enzoo404/gravitybox/releases/latest) 获取附 `.sha256` 的 `.zip` / `-setup.exe`：

```powershell
irm https://raw.githubusercontent.com/Enzoo404/gravitybox/main/tools/install-win.ps1 | iex
```

未商业签名的开源包首次触发 SmartScreen 时，点 **更多信息 → 仍要运行** 即可。

</details>

- **macOS Intel (`x86_64`)**：本机源码构建 — 需 Node 22 + Xcode CLT（缺 Chrome 先跑 `node tools/setup-test-browser.mjs`），执行 `npm ci && npm run package:mac`。
- **连接、升级与卸载**：从 **GravityBox** 打开 Antigravity（已外部启动时点 **「安全重启以连接」**）。升级保留 `~/Library/Application Support/GravityBox` 与 `%APPDATA%\GravityBox`；卸载不触碰官方文件。

---

## 安全与隐私

<table>
  <thead>
    <tr>
      <th align="left" width="16%">安全原则</th>
      <th align="left" width="84%">工程实现</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><b>零遥测外联</b></td>
      <td>无统计、云端配额直连或反代；<b>定价同步</b>默认关闭且仅拉纯数据（绝不下发代码）；<b>更新检查</b>默认关闭且仅读 Release 元数据，主动触发或开启自动下载时才下载安装包，并校验 SHA-256；发布产物另提供 <b>SLSA Build Provenance</b> 构建证明，可独立核验；「仅手动」配额零后台轮询。</td>
    </tr>
    <tr>
      <td><b>不改官方包</b></td>
      <td>全程 <code>127.0.0.1</code> CDP 隔离世界 + 只读投影，绝不改包或重签；仅在用户主动确认切号时按事务写入官方 <code>state.vscdb</code> 登录行与系统凭据。</td>
    </tr>
    <tr>
      <td><b>隔离与保护</b></td>
      <td>全程仅在隔离世界按需挂载 HUD，绝不改写官方界面文案或编辑区正文；本地账号池（<code>accounts/&lt;id&gt;.json</code>）存于用户目录（macOS <code>0600</code> / Windows 用户权限，非加密），官方登录态由 Keychain / Windows 凭据管理器（2560B + 清零）读写；Windows IPC 由客户端助手（<code>win-helper</code>）单句柄核验服务端 PID/SID/完整性后传 256-bit <code>authToken</code>，Node 校验并配严格 Tauri CSP。</td>
    </tr>
    <tr>
      <td><b>脱敏与清理</b></td>
      <td><code>⇧⌘M</code> / <code>Ctrl+Shift+M</code> 一键脱敏界面、SSH 标签、弹窗、辅助功能与请求明细导出（JSON/CSV）；删号清理已完成恢复快照（受阻时入重试队列并提示）；缓存清理走系统废纸篓 / 回收站（<code>IFileOperation</code>，回收站不可用时回退 <code>maintenance-trash</code> 支持还原）。详见 <a href="./SECURITY.md"><code>SECURITY.md</code></a>。</td>
    </tr>
  </tbody>
</table>

---

## 架构与源码构建

<details>
<summary>查看系统架构图</summary>

```mermaid
flowchart LR
  UI["桌面前端<br/>macOS: Swift 6 / AppKit · Win: Tauri 2 / React"] <-->|"macOS: UDS · Win: 客户端 SID 核验 Named Pipe + authToken"| Core["核心引擎 (Node 22 / TypeScript)<br/>四阶段切号 · SQLite 账本 · 配额融合"]
  Core -->|"本机回环 CDP (零改包)"| IDE["官方正式版 Antigravity<br/>对话状态栏 HUD · SSH 远端桥接"]
  Core -->|"只读分析 · 确认切号写入 · 废纸篓/回收站"| Local["本机数据与凭据<br/>macOS App Support / Keychain · Win %APPDATA% / 凭据管理器"]
```

</details>

<details>
<summary>从源码构建与仓库目录结构（macOS / Windows）</summary>

<p>
  <a href="https://github.com/Enzoo404/gravitybox/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Enzoo404/gravitybox/ci.yml?branch=main&style=flat-square&logo=github&label=macOS%20CI" alt="macOS CI Status"></a>
  <a href="https://github.com/Enzoo404/gravitybox/actions/workflows/ci-windows.yml"><img src="https://img.shields.io/github/actions/workflow/status/Enzoo404/gravitybox/ci-windows.yml?branch=main&style=flat-square&logo=github&label=Windows%20CI" alt="Windows CI Status"></a>
</p>

需 **Node.js `>=22.15.0 <23`**，macOS 需 **Xcode CLT**（`gate`/`package:mac` 另需 Chrome 或 `node tools/setup-test-browser.mjs`），Windows 需 **Rust + MSVC + WebView2**（`.exe` 另需 NSIS）。详见 [`CONTRIBUTING.md`](./CONTRIBUTING.md) 与 [`PROJECT.md`](./PROJECT.md)。

```bash
git clone https://github.com/Abel013123/gravitybox.git && cd gravitybox && npm ci
npm run dev:mac         # macOS 沙盒增量编译启动（-- --watch / -- --live）
npm run lint            # Biome 全仓静态 Lint
npm run gate -- push    # 变更精准并行门禁（AST 影响图 + 增量 Swift）
npm test                # 编译 TS、校验价格资产并跑单元/集成测试
npm run gate -- pr      # 完整 PR 门禁（隐私/架构棘轮/安全红线/单测/浏览器 E2E/原生 Swift）
npm run gate -- release # 零缓存发版门禁 + Swift -O + 发版凭证签发
npm run package:mac     # 按本机架构（arm64 / x86_64）构建 .app 与 .dmg
npm run test:win        # 后端快测 + Win32 助手与 Tauri Rust 测试（Windows）
npm run package:win     # Windows 自包含 .zip（--installer 生成 NSIS .exe）
```

```text
gravitybox/
├── native/       # Swift 6 / AppKit + SwiftUI 主控制台、活跃热力图、MenuFloatingPanel、年度回顾与更新器（macOS）
├── src/          # Node 22 / TS 核心（accounts/、controller/、hud/、insights/、ipc/、md-polish.ts、poster/、usage/、platform/、upstream/）
├── windows/      # 同仓隔离 Windows x64 客户端（win-helper Rust Win32 + Tauri 2 / React，同步上游）
├── runtime/      # CDP 隔离世界双语 HUD、布局模式（hud-layout-mode.js）注入脚本（checkJs 校验）
├── assets/       # 图标、应用与 HUD 双语 i18n、模型/定价目录与 Retina 截图
├── test/         # 领域单测、3 路并行 Chromium E2E（browser/）、跨平台与 6 路并行 Swift UI（native-ui/）
└── tools/        # Swift 增量/开发、变更路由、门禁与打包发版工具
```

</details>

---

## 常见问题

<details>
<summary><b>为什么新版移除了「Antigravity 界面汉化」与「自动同步汉化词典」？</b></summary>

Antigravity 官方已全量稳定支持原生简体中文。为坚守轻量、零侵入、低风控的伴侣定位，GravityBox 已正式退役第三方 DOM 文本汉化与词典热同步，不再向官方界面注入文本替换；GravityBox 自身主控制台与对话状态栏 HUD 仍完整保留中英双语切换。若官方个别斜杠命令或插件描述暂时仍为英文，将随官方后续版本自然补齐。升级后旧配置会被安全兼容忽略；个人 `词典/` 目录完整保留，已失效的旧缓存快照（`last-valid-dictionary.json`、`native-language-backup.plist`）会在启动维护时自动安全移入废纸篓/回收站，绝不硬删。

</details>

<details>
<summary><b>为什么切号前需要先退出 Antigravity？</b></summary>

运行中的 Antigravity 持有 `state.vscdb` 与凭据锁。GravityBox 先确认优雅退出并保护可见窗口（绝不后台静默强杀；Windows 端仅在用户显式确认且复核无可见顶层窗口后才允许终止无窗口残留进程），再以四阶段快照事务写入 `state.vscdb`、系统凭据与同源 `agy` 配置；提交前失败自动回滚，结果不确定时暂停覆盖并保留恢复日志。

</details>

<details>
<summary><b>为什么 Antigravity 升级后，不需要重打 <code>app.asar</code> 补丁？</b></summary>

GravityBox 运行期经 `127.0.0.1` CDP 隔离世界挂载对话状态栏 HUD 与 SSH 远端观测桥接，全程不修改官方应用包；关闭 HUD 开关后立即退出页面注入并保持配额、账本与切号能力完整可用。

</details>

<details>
<summary><b>Antigravity <code>2.33.0+</code> 提示「未开启调试端口」（<code>--remote-debugging-port=0</code>）怎么办？</b></summary>

从 GravityBox 左下角 **「打开 Antigravity」**（或开启 **启动时自动打开 Antigravity**），或点总览页 **「安全重启以连接」** 优雅重连（绝不静默强杀可见窗口；Windows 结束无窗口残留需显式确认）。

</details>

<details>
<summary><b>如何免 TUN 单独给 Antigravity 配 HTTP/HTTPS 代理？</b></summary>

在 **设置 → 代理转发（免 TUN）** 选 **跟随系统代理** 或 **手动配置**（`http(s)://主机:端口`），直接注入代理环境变量并检测 Shell 冲突。

</details>

<details>
<summary><b>多账号切换会同步 <code>agy</code> CLI 吗？配额监控会触发云端风控吗？</b></summary>

会非侵入同步已存在的同源 `agy` CLI 凭据（与 `@google/gemini-cli` 隔离）。已彻底移除 `cloudcode-pa` 云端轮询，配额仅读运行中本机/SSH `language_server`，支持零后台 **「仅手动」** 模式。

</details>

<details>
<summary><b>首次打开遇到 Gatekeeper 或 SmartScreen 拦截怎么办？</b></summary>

开源版未商业公证/签名：macOS 执行一次 `xattr -cr /Applications/GravityBox.app`，Windows 点 **更多信息 → 仍要运行**。正式包均附 `.sha256` 校验。

</details>

---

## 参与贡献、致谢与开源协议

参见 [`CONTRIBUTING.md`](./CONTRIBUTING.md)、[`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md)、[`SECURITY.md`](./SECURITY.md) 与 [`CHANGELOG.md`](./CHANGELOG.md)，欢迎提交 [GitHub Issues](https://github.com/Enzoo404/gravitybox/issues)。

**致谢**：`@Agonie0v0`、`@lvyandev`、`@dysonkai`、`@Allenbayern`、`@willingning-coder`、`@YangFuting`、`@MongoRolls`、`@CodingOX`、`@wjf2016`、`@huaxu0098`、[`CHANGELOG.md`](./CHANGELOG.md) 全体贡献者与 [LINUX DO](https://linux.do/) 社区。

<p align="center">
  <sub><a href="./LICENSE">MIT License</a> · 第三方许可：<a href="./THIRD_PARTY_NOTICES.md">THIRD_PARTY_NOTICES.md</a> · 与 Google、Apple 或 Microsoft 无官方从属或背书关系。</sub>
</p>
