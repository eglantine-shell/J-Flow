# J-Flow V3.2.1

V3.2.1 修复三处日常使用问题，延续 V3.2 的功能和数据格式。

## 本次修复

- 重复 Todo 调整顺序或移到白天 / 晚上后，切换日期、重新加载时保留当天的手动调整；下一次新实例仍按模板默认值生成。
- 完成 / 删除事项按本地日期进入日志，修复凌晨事项可能被记到前一天的问题。
- 种草清单选择“全部”时，场景筛选正常生效；多场景仍按任一命中筛选。

## 下载与平台状态

- **macOS Apple Silicon（arm64）**：下载 `J-Flow-V3.2.1.dmg`。本轮已完成 Electron 手工测试、DMG 完整性与挂载检查，并核对包内版本、图标和修复代码。
- **Windows 安装版（推荐）**：[J-Flow-V3.2.1-win-setup.exe](https://github.com/eglantine-shell/J-Flow/releases/download/v3.2.1/J-Flow-V3.2.1-win-setup.exe)。用户已于 2026-11-29 完成 Windows 真机验证。
- **Windows 免安装版**：[J-Flow-V3.2.1-win-portable.exe](https://github.com/eglantine-shell/J-Flow/releases/download/v3.2.1/J-Flow-V3.2.1-win-portable.exe)。Portable 首次启动需要自解包，通常比安装版更慢。
- Windows 源码交接 ZIP 保留供开发构建使用，**不是 exe 安装包**；构建步骤在 ZIP 内的 `windows-handoff-v3.2.1.md`。
- 网页端继续保留既有 V2 参考版本。

## 校验与升级

- 下载 `SHA256SUMS.txt` 核对附件校验值；Windows 源码 ZIP 另附同名 `.sha256` 文件。
- macOS DMG SHA256：`53e6cb8bdd4a3312397e16b2feba680e04bf3584d409c055b731d3cfcb1b3fdb`。
- Windows setup SHA256：`2276ab7abd5d4d3770dc0f117c0a6a9ed9f94899d75187c11a751ec9a0e5e4f3`。
- Windows portable SHA256：`3f10726e186cb823d8814eedb02186b4ba9fc97dd56909539ebe32562182b2ef`。
- 安装前退出正在运行的旧版和测试版，再替换应用；用户数据目录和原始时间戳保持原格式。
- 本次不自动恢复已经被覆盖的旧排序，也不批量重算历史日志。
- macOS 包使用 ad-hoc 签名，未使用开发者证书、未公证。

## 验证记录

- 排序 / 日志专项测试 24 项通过；种草筛选、计数和排序组合验证 8 项通过。
- Electron 类型检查、桌面构建和 macOS 打包通过。
- Mac 源码全量测试基线为 126 项通过、1 项既有失败（桌面存储测试的模拟 `window` 缺少 `location`）；前端原有 32 处类型诊断未增加。
- Windows 两个 exe 已由用户完成真机验证；本轮另外核对了 PE 文件版本 / 产品版本均为 `3.2.1`，并为附件提供 SHA256。
