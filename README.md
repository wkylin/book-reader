# 栖页 · Book Reader

一个运行在浏览器里的个人书架，支持导入 PDF、EPUB、FB2、TXT 和 CBZ，使用 `InteractiveBook` 展示书页，提供章节导航、正文检索、书签、摘录、高亮、笔记及个性化阅读设置。

## 开发

需要 Node.js 22.18 或更高版本，以及 pnpm。测试使用 Node 的 TypeScript 类型剥离能力；推荐使用 Node.js 24。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

常用检查：

```sh
pnpm lint       # Oxlint
pnpm typecheck  # TypeScript 项目检查
pnpm test       # Node 测试：书页、解析和存储队列
pnpm check      # 以上三项
pnpm build      # 类型检查及生产构建
pnpm preview    # 本地预览生产构建
pnpm exec playwright install chromium  # 首次运行浏览器测试
pnpm test:browser  # 在 pnpm build 后验证生产构建
```

## 代码结构

```text
src/
  app/             启动时加载书库、组织持久化写入
  domain/          书籍数据类型、格式与阅读页计算
  features/
    shelf/         书架、搜索筛选、文件导入及专属组件和样式
    reader/        阅读器界面与 InteractiveBook 集成
  infrastructure/ 浏览器 IndexedDB 存储
  parsers/         各格式解析及文本分页
  store/           阅读器状态和用户设置
  App.tsx          应用视图装配
  index.css        全局基础样式
tests/             Node 测试及 browser/ 下的 Playwright 回归
```

PDF 由 `InteractiveBook` 打开原文件，CBZ 展示原始画页。EPUB、FB2 和 TXT 使用可重排的内容记录。阅读位置保存原始页码或文本片段与字符偏移，调整字体和布局后沿用同一位置。

首次进入可以试读 16 篇导读和一部原创漫画《云端邮局》。导入书籍后会切到个人书架，回访时首页可一键续读最近打开的个人藏书。打开书时，当前封面和翻动的纸页会陪伴正文分页或图像加载，正文就绪后展开。退出时书页合拢并飞回所选封面。系统或阅读设置开启「减少动画」时使用静态封面，准备期间也可返回书架。

## 本地数据

个人藏书保存在当前浏览器的 IndexedDB（`book-reader-library`）。书架读取目录摘要和阅读记录，打开时再加载正文。翻页、标注和删除按变更写入，来自不同标签页的独立笔记按记录 ID 合并。书架来源、全局偏好和对内置示例的更改保存在 localStorage（`qiyue-reader-settings`）。

旧书库会在同一事务中迁移。无法迁移的记录保留原数据，首页提供导出入口，其他书籍仍可阅读。保存失败可重试。在「我的书架 → 管理」可导出和恢复 ZIP 备份，包含书籍、阅读位置和标注，恢复时跳过书架中相同 ID 的书籍。移除书籍后也可直接撤销。

生产构建按需载入阅读器和各格式解析器。浏览器 Performance 面板可查看 `qiyue:shelf-ready`（导航到书架可用）和 `qiyue:pages-ready`（开书到正文就绪）。浏览器回归覆盖移动与桌面开合动效、PDF 精确续读、文字重排和高亮，以及导入和存储流程。

### 图片与封面

项目自身的静态图片放在 `public/`。用户导入的书籍不写入这些项目目录：PDF 封面由首页渲染，EPUB、FB2 和 CBZ 封面从书籍中提取，TXT 或无法提取封面的书使用生成的封面。导入后的封面以 data URL 随书籍保存在浏览器 IndexedDB 中；PDF 文件也存放在 IndexedDB。阅读时的 `blob:` URL 是浏览器生成的临时本地地址。

导入 EPUB 时，图片资源可能需要在解析阶段通过 URL 读取，成功读取的图片会转换为 data URL 保存。新导入的 EPUB 按原顺序保留正文、插图和图注，无法读取的插图在原处提示。此前导入时缺失的插图需要从原文件重新导入。下载到系统文件夹的电子书和封面预览需要通过书架的“导入书籍”选择，才会出现在网页书架。
