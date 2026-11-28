# J-Flow V3.2.1 Windows 源码交接

交接日期：2026-11-28。目标：使用当前已验收源码，在 Windows 真机生成并验证 V3.2.1 安装包。

## 当前有效状态

- `package.json version = 3.2.1`。
- macOS 独立数据副本的 Electron 手工测试已由用户确认可用，DMG 已打包并通过完整性、挂载、版本、图标和包内代码检查。
- Windows V3.2.1 exe 尚未生成。旧 V3.2 exe 和 2026-07-18 的源码 ZIP 不包含本轮修复。
- 这是当前工作区快照，包含尚未提交的修复和新增回归测试；无需依赖 Git 历史即可构建。
- 本轮三项修复：重复 Todo 保留当天手动排序与日夜归属；完成 / 删除日志按本地日期归档；种草“全部”清单下场景筛选独立生效。
- 没有新依赖、持久化字段或数据库 migration；不回填已经被覆盖的旧排序，不批量重算历史日志。
- 先读 `handoff.md`，然后按 `AGENTS.md` 阅读主文档。其他排查项尚未获准修复，不要混入这次打包。

## 接收与解压

- 源码包：`J-Flow-V3.2.1-win-handoff-source-20261128.zip`。
- 校验文件：`J-Flow-V3.2.1-win-handoff-source-20261128.zip.sha256`，随源码包交付。最终 ZIP 的 SHA256 以此文件为准，不将 ZIP 自身的哈希写进包内文档。
- ZIP 根目录直接包含 `package.json`，请解压到一个新的、可写的源码目录，例如 `E:\J-Flow\J-Flow-V3.2.1-Workspace`，不要覆盖旧源码目录。
- 包内含完整源码、测试、文档、锁文件、图标原稿、Windows 打包脚本和 `build/icon.png`。
- 不含 `.git`、`node_modules`、包管理器缓存、`dist*`、`release`、旧 ZIP、`.env*`、用户数据库、备份或临时测试副本。

PowerShell 校验（在 ZIP 与校验文件所在目录执行）：

```powershell
$archiveName = 'J-Flow-V3.2.1-win-handoff-source-20261128.zip'
$expectedHash = ((Get-Content "$archiveName.sha256" -Raw).Trim() -split '\s+')[0]
$actualHash = (Get-FileHash $archiveName -Algorithm SHA256).Hash
if ($actualHash -ne $expectedHash) { throw '源码 ZIP 的 SHA256 不一致，停止解压和打包。' }
```

## 环境与依赖

- 本轮 Mac 构建环境为 Node `24.15.0`、pnpm `10.33.0`；Windows 可沿用上一轮有效的 Node / pnpm 环境。
- 项目锁定 pnpm `10.33.0`；锁文件中的 Electron 为 `41.3.0`、electron-builder 为 `26.8.1`。
- 必须在 Windows 安装依赖，源码包不会携带 Mac 的 `node_modules` 或 Electron runtime。
- 先确认 `node`、`corepack` 和 `pnpm` 在当前 PATH 可用；打包脚本内部也会调用 `pnpm`。

```powershell
Get-Command node
Get-Command corepack
Get-Command pnpm
node --version
corepack pnpm --version
node -p "require('./package.json').version"
corepack pnpm install --frozen-lockfile
```

最后一条版本查询应输出 `3.2.1`。每条命令完成后检查结果，安装失败时先处理环境，不继续使用不完整的依赖目录。

历史环境问题供定位：

- `node` 曾被 WindowsApps 路径拦截。上一轮使用 `E:\J-Flow\.pnpm-tools` 中的 Node / pnpm shim；若复用该环境，确认它在 PATH 前部，且 electron-builder 子进程也能找到 `pnpm`。
- Electron postinstall 曾遇到 `ECONNRESET`。先确认完整的 Windows Electron `41.3.0` runtime 可用；既有打包命令已配置镜像，不要复制 Mac 的 runtime 代替。
- 图标生成曾因覆盖只读文件失败。当前 ZIP 中 `build/icon.png` 设置为可写；若仍遇到问题，先检查解压目录权限，不要删除生成图标或写入 exe 图标的步骤。

## 验证与已知基线

先生成 Windows 图标并检查 Electron 类型：

```powershell
corepack pnpm run sync:icon
Test-Path .\build\icon.ico
corepack pnpm exec tsc -p electron/tsconfig.json --noEmit
```

`Test-Path` 应为 `True`。`sync:icon` 会调用仓库中的 PowerShell 脚本生成 ICO；`afterPack` 会为 exe 写入图标，缺图标或 `rcedit.exe` 时应排查依赖，而不是跳过这一步。

本轮排序 / 日志专项测试（Mac 基线为 24 项通过）：

```powershell
corepack pnpm exec vitest run electron/selected-date-state.test.ts src/features/recurrence/auto-generated.test.ts electron/daily-logbook.test.ts src/features/logbook/logbook-service.test.ts
```

可再执行源码全量测试和前端实际类型检查，分别保留结果：

```powershell
corepack pnpm exec vitest run --exclude "**/dist-electron/**"
corepack pnpm exec tsc -p tsconfig.app.json --noEmit --incremental false
```

已知基线与 Windows 待验证项：

- 源码全量测试在 Mac 为 **126 通过、1 失败**；既有失败是 `src/db/storage.desktop.test.ts` 的模拟 `window` 缺少 `location`。
- 前端实际类型检查有 **32 处既有报错**，本轮修复前后诊断一致。普通 `tsc --noEmit` 没有覆盖前端源码，不能用其成功替代上述实际检查。
- `package:win:*` 走 Vite renderer 构建与 Electron 编译；已知前端类型诊断不等于这条打包链路会失败。新出现的诊断、编译失败或运行失败应单独报告。
- Windows 历史上出现过 SQLite 测试清理目录的 `EBUSY`：cached SQLite 连接 / WAL / SHM 句柄未释放。本次源码保留现状，尚未在 Windows 复测。遇到时记录用例和调用栈，区分“业务断言失败”和“测试收尾失败”，不要声称全绿或顺带改动生产数据库逻辑。
- Vite 大 chunk、缺少 description / author、Node SQLite experimental 与 DEP0190 提示曾在既有构建中出现；保留日志即可。

## Windows 打包

依次执行，每一步成功后再继续：

```powershell
corepack pnpm run build:desktop
corepack pnpm run package:win:dir
corepack pnpm run package:win:portable
corepack pnpm run package:win:nsis
```

预期产物：

- `release/win-unpacked/J-Flow.exe`
- `release/J-Flow-V3.2.1-win-portable.exe`
- `release/J-Flow-V3.2.1-win-setup.exe`
- `release/J-Flow-V3.2.1-win-setup.exe.blockmap`（如果本次生成）

先确认目录版能启动，再验证 portable 和 setup。当前沿用自用分发方式，不新增正式证书签名流程。

## 真机点检与回传

测试前退出旧 J-Flow 和开发版，保留现有数据目录；升级前可通过应用导出 JSON 备份。不要把 Mac 数据库放进安装包，也不要删除用户数据目录。

- 目录版启动后能正常显示页面，exe / 托盘 / 快捷方式图标正确；setup 能安装、启动并保留原有数据。
- 对重复 Todo 做同组排序、跨日夜调整，切换日期再返回后仍保留；下一次新实例继续按模板默认值生成。
- “全部 + 场景”“具体清单 + 场景”、多场景任一命中、取消筛选，以及数量和兴趣排序正确。
- Windows 上排序 / 日志专项测试通过；日志按本地日期归档，旧历史快照不会因升级被批量改写。
- 新增、编辑、完成、取消完成和 JSON 导出等基本操作正常。

回传两个 exe、可用的 setup blockmap、构建 / 测试与上述点检结果。记录工具版本和以下 SHA256；若为 Windows 兼容做了必要源码修复，同时回传准确 diff，便于并回 Mac 工作区。

```powershell
Get-FileHash .\release\J-Flow-V3.2.1-win-portable.exe -Algorithm SHA256
Get-FileHash .\release\J-Flow-V3.2.1-win-setup.exe -Algorithm SHA256
```

Windows 端确认完成前，不把旧 V3.2 exe 改名成 V3.2.1，也不将“交接包已准备”标记成“Windows 已构建验证”。
