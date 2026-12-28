# 栖页 · Book Reader

一个运行在浏览器里的个人书架，支持导入 PDF、EPUB、FB2、TXT 和 CBZ，使用 `InteractiveBook` 展示书页，并保存阅读进度和书签。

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
```

## 代码结构

```text
src/
  app/             启动时加载书库、组织持久化写入
  domain/          书籍数据类型、格式与阅读页计算
  features/
    shelf/         书架、搜索筛选、文件导入及专属组件和样式
    reader/        阅读器界面与 InteractiveBook 适配
  infrastructure/ 浏览器 IndexedDB 存储
  parsers/         各格式解析及文本分页
  store/           阅读器状态和用户设置
  App.tsx          应用视图装配
  index.css        全局基础样式
tests/             Node 自动回归测试
```

PDF 通过 `pdfUrl` 交给 `InteractiveBook`；CBZ 图片通过 `pageImages` 展示；EPUB、FB2 和 TXT 先解析为文本页。阅读进度与书签使用组件的书叶索引，图片及 PDF 的两面对应一张书叶。

## 本地数据

书籍、进度和书签保存在当前浏览器的 IndexedDB（`book-reader-library`）；主题等设置保存在 localStorage（`qiyue-reader-settings`）。数据不会自动同步到其他浏览器或设备，清理站点数据也会删除这些本地数据。

书籍数据使用 `src/domain/book.ts` 中的当前结构：每本书都包含格式和来源文件名；PDF 还包含文件与页数，CBZ 包含图片面数。应用只读取此结构，不转换旧数据。数据不符合当前结构时会停止加载，不会覆盖现有书库。

写入失败时界面会显示重试入口；加载失败时不会用空书架覆盖现有数据。存储测试覆盖当前数据读写、写入顺序、待写入快照合并和错误处理；浏览器交互仍需在真实浏览器中验证。
