# Eudic Sync

Eudic Sync is an Obsidian plugin for managing English word notes and syncing selected note content to Eudic.

It is built for a workflow where Obsidian remains the writing and review space, while Eudic stores the final synced word notes and studylist assignments.

## What it does

- Syncs managed Obsidian word notes to Eudic.
- Tracks dirty/synced state before pushing note content.
- Syncs and repairs Eudic studylist assignment metadata.
- Supports managed reference notes embedded from word notes.
- Renders semantic `eudic-block` sections for preview and final Eudic output.
- Provides commands for syncing, repairing metadata, formatting markers, and extracting references.
- Adds optional note header and status bar sync controls.

## Before you use it

1. Install the plugin in Obsidian.
2. Open Eudic Sync settings.
3. Set the word notes folder and reference notes folder.
4. Add your Eudic Authorization token.
5. Test with one word note before syncing a larger set.

The default folder examples are:

- `Eudic/Words`
- `Eudic/References`

## Common commands

- `Sync current word`
- `Sync all dirty words`
- `Sync words referencing current Reference`
- `Refresh Eudic studylists`
- `Pull studylist assignments from Eudic`
- `Push all dirty studylist assignments to Eudic`
- `Rebuild reference graph`
- `Repair All reference metadata`
- `Format current Eudic note bold markers`
- `Create reference from selection`
- `Extract current Eudic block to reference`
- `Wrap selection as Eudic block`
- `Insert Eudic block`

`Sync words referencing current Reference` is available while a managed Reference note is active and from the Reference file menu. It checks only word notes that embed that Reference, uploads only changed final Eudic content, and does not process unrelated dirty words or studylist assignments. The plugin does not assign a default hotkey; you can bind one in Obsidian's Hotkeys settings.

## Blank lines in synced notes

- Blank lines between ordinary content are preserved in Eudic.
- Beside a thematic break, an `eudic-block` fence, or a standalone embed, the first blank line is treated as Obsidian source formatting and is not added as visible Eudic spacing.
- Additional blank lines beside those structures are preserved. For example, two source blank lines produce one visible blank line in Eudic.
- Sync rendering never writes placeholders, literal `\n` text, or generated `<br>` tags back into the Obsidian Markdown file.

## New word initialization

- A new Markdown note created inside the configured word folder is initialized with the complete managed Properties set, including `lang: en`, a stable `eudic_link_id`, the current `eudic_uri`, dirty state, reference metadata, and paired studylist metadata.
- “Default studylists for new words” in plugin settings controls which cached Eudic categories are assigned. The defaults are `略｜我的生词本` (`0`) and `Obsidian Sync` (`134223429171042864`). Choosing no defaults creates empty studylist arrays with a synced studylist state.
- Changing this setting affects only future notes and clearly incomplete creation shells. It does not enroll existing normalized notes or push anything to Eudic.
- Renaming a word note does not rewrite its Properties. The sync preflight refreshes `eudic_uri` from the final filename (or an explicit `word` property) immediately before an explicit sync.

## Install with BRAT

1. Install the [BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin from Obsidian Community Plugins.
2. Enable BRAT.
3. In BRAT, choose the option to add a beta plugin.
4. Paste this repository URL:

   `https://github.com/TheodorePeng/obsidian-eudic-sync-peng`

5. Confirm the install, then enable Eudic Sync in Obsidian.

## Update with BRAT

1. New versions are published through GitHub Releases.
2. The release tag matches the plugin version in `manifest.json`.
3. BRAT downloads the release assets for the plugin files.
4. After updating, reload Obsidian if needed.

## Requirements

- Obsidian 1.7.7 or later
- A Eudic account and Eudic Authorization token
- Network access to the Eudic API

## Privacy and local data

- Your Eudic Authorization token is stored by Obsidian in the local plugin settings file, usually `data.json`.
- `data.json` is intentionally ignored by Git and should not be committed or published.
- Exported settings backups can include the Eudic Authorization token. Treat exported backups as sensitive files.
- The plugin sends selected managed note content and studylist operations to Eudic when you run sync-related commands.

## Repository layout

- `src/` contains the TypeScript source code.
- `main.js` is the bundled plugin entry file used by Obsidian and BRAT releases.
- `styles.css` contains plugin styles.
- `manifest.json` and `versions.json` are used for Obsidian and BRAT releases.
- `tests/` contains local unit and behavior tests.
- `data.json` is local settings data and should not be committed.
- `eudic-sync-original-base.zip` is the original base version archive of this plugin. It can be used as a recovery starting point if the project needs to be rebuilt from scratch.

---

# Eudic Sync 中文说明

Eudic Sync 是一个 Obsidian 插件，用于管理英语单词笔记，并将选定的笔记内容同步到欧路词典。

它适合这样的工作流：在 Obsidian 中写作、整理和复习单词笔记，再把最终需要同步的内容写入欧路词典。

## 主要功能

- 将受管理的 Obsidian 单词笔记同步到欧路词典。
- 在推送笔记内容前追踪 dirty/synced 状态。
- 同步和修复欧路词典生词本分类相关元数据。
- 支持从单词笔记嵌入受管理的 reference 笔记。
- 渲染语义化 `eudic-block` 区块，用于预览和最终同步输出。
- 提供同步、元数据修复、标记格式化、reference 提取等命令。
- 可选显示笔记标题栏同步按钮和状态栏同步入口。

## 使用前准备

1. 在 Obsidian 中安装插件。
2. 打开 Eudic Sync 设置页。
3. 设置单词笔记文件夹和 reference 笔记文件夹。
4. 填入欧路词典 Authorization token。
5. 先用一个单词笔记测试，再批量同步更多笔记。

默认文件夹示例：

- `Eudic/Words`
- `Eudic/References`

## 常用命令

- `Sync current word`
- `Sync all dirty words`
- `Sync words referencing current Reference`
- `Refresh Eudic studylists`
- `Pull studylist assignments from Eudic`
- `Push all dirty studylist assignments to Eudic`
- `Rebuild reference graph`
- `Repair All reference metadata`
- `Format current Eudic note bold markers`
- `Create reference from selection`
- `Extract current Eudic block to reference`
- `Wrap selection as Eudic block`
- `Insert Eudic block`

当受管理的 Reference 笔记处于活动状态时，可以从命令面板执行 `Sync words referencing current Reference`，也可以从该 Reference 文件的右键菜单执行。它只检查嵌入了当前 Reference 的词条，只上传最终欧路内容发生变化的词条，不处理无关的 dirty 词条或生词本归属。插件不预设快捷键；可在 Obsidian 的快捷键设置中自行绑定。

## 同步后的空行规则

- 普通内容之间的空行会保留到欧路词典。
- 分割线、`eudic-block` 围栏或独占一行的嵌入链接旁，第一个空行只用于保持 Obsidian 源码清爽，不会变成欧路词典中的额外留白。
- 这些结构旁更多的空行会继续保留。例如，源码中的两个空行会在欧路词典中留下一个可见空白行。
- 同步渲染不会把占位符、可见的 `\n` 字样或生成的 `<br>` 标签写回 Obsidian Markdown 文件。

## 新词条初始化

- 在已配置的单词笔记文件夹中新建 Markdown 文档时，插件会补齐完整的受管理 Properties，包括 `lang: en`、稳定的 `eudic_link_id`、与当前词条一致的 `eudic_uri`、dirty 状态、reference 元数据以及成对的生词本元数据。
- 插件设置中的 “Default studylists for new words” 用于选择新词条默认加入的已有欧路生词本。预设为 `略｜我的生词本`（`0`）和 `Obsidian Sync`（`134223429171042864`）；若不选择任何默认项，新词条会写入空数组并将生词本状态设为 synced。
- 修改此设置只影响以后新建的词条及明确识别出的创建残缺词条，不会把既有的规范词条追溯加入生词本，也不会自动向欧路词典推送。
- 重命名单词笔记时不自动重写 Properties；用户明确执行同步后，插件会在同步前置阶段依据最终文件名（或显式 `word` 属性）刷新 `eudic_uri`。

## 通过 BRAT 安装

1. 在 Obsidian 社区插件中安装 [BRAT](https://github.com/TfTHacker/obsidian42-brat)。
2. 启用 BRAT。
3. 在 BRAT 中选择添加 beta 插件。
4. 粘贴本仓库地址：

   `https://github.com/TheodorePeng/obsidian-eudic-sync-peng`

5. 确认安装，然后在 Obsidian 中启用 Eudic Sync。

## 通过 BRAT 更新

1. 新版本通过 GitHub Releases 发布。
2. Release tag 与 `manifest.json` 中的插件版本保持一致。
3. BRAT 会下载 release assets 中的插件文件。
4. 更新后如有需要，重新加载 Obsidian。

## 环境要求

- Obsidian 1.7.7 或更高版本
- 欧路词典账号和 Eudic Authorization token
- 能够访问欧路词典 API 的网络环境

## 隐私与本地数据

- Eudic Authorization token 由 Obsidian 保存在本地插件设置文件中，通常是 `data.json`。
- `data.json` 已被 Git 忽略，不应该提交或发布。
- 导出的设置备份可能包含 Eudic Authorization token，请按敏感文件保管。
- 当你运行同步相关命令时，插件会将选定的受管理笔记内容和生词本操作发送到欧路词典。

## 仓库结构

- `src/` 存放 TypeScript 源码。
- `main.js` 是 Obsidian 和 BRAT release 使用的打包入口文件。
- `styles.css` 存放插件样式。
- `manifest.json` 和 `versions.json` 用于 Obsidian 和 BRAT 发布。
- `tests/` 存放本地单元测试和行为测试。
- `data.json` 是本地设置数据，不应提交到 Git。
- `eudic-sync-original-base.zip` 是本插件的原始基础版本压缩包。如果项目需要从头重建，可以将其作为恢复起点。


## 词根采集与回填

Raycast 的 **Save Root Entry (Current)** 和 **Save Root Entry by Word** 会请求打开整理预览。新词根先保存，已有词根则在预览中显示采集结果与当前笔记的差异。确认后，Eudic Sync 仅应用安全项。冲突和依赖冲突的改动会列在预览中，等待人工核对。未入库单词的分析继续保存在词根。

打开已有词根后可以手动执行 **Reconcile Root Entry**。使用 **Reconcile All Root Entries** 可选择多个历史词根，一起预览并确认安全回填。新增词条与历史词根匹配时，提示中的 **Review matches** 会进入同一流程。可在插件设置中关闭新词提示。

如出现部分失败，通知会标出尚未处理的文件和恢复清单。清单位于插件目录的 `root-reconcile-*.json`，记录相关文件的路径、预览前原文和计划写入内容。修改前请比对磁盘现状。可重新预览未完成项，或按清单逐文件恢复，并保留之后的编辑。恢复完成或确认无需恢复后，可以清理相应清单。
