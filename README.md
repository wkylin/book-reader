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

PDF 通过 `pdfUrl` 交给 `InteractiveBook`；CBZ 图片通过 `pageImages` 展示；EPUB、FB2 和 TXT 先解析为文本页。阅读位置使用原始 PDF/图片页码或原始文本片段与字符偏移，阅读器根据当前字体、纸张边距和显示模式进行分页。旧书签的书叶索引会在读取时转换为内容位置。

## 本地数据

书籍、阅读位置、书签、摘录、高亮、笔记和单书阅读设置保存在当前浏览器的 IndexedDB（`book-reader-library`）；全局阅读设置及示例书架保存在 localStorage（`qiyue-reader-settings`）。数据不会自动同步到其他浏览器或设备，清理站点数据也会删除这些本地数据。

书籍数据使用 `src/domain/book.ts` 中的当前结构：每本书都包含格式和来源文件名；PDF 还包含文件与页数，CBZ 包含图片面数。早期版本的数字书签、目录索引和进度仍可读取。新增阅读记录字段兼容已有书籍，数据不符合支持的格式时会停止加载，不会覆盖现有书库。

书架分为“我的书架”和“示例书架”两个独立来源。每次打开默认展示“示例书架”的 17 本内置示例书，包括 16 本 EPUB/TXT 导读与试读和原创 CBZ 漫画《云端邮局》。示例资源内置于项目，无需联网下载。示例书架可在界面上直接删除或“恢复示例书架”，其状态单独保存在 localStorage 中，不会写入或覆盖“我的书架”。点击“我的书架”即可回到自己导入的书；导入新书时会自动切换到“我的书架”。早期版本误写入个人书库的 `starter-*` 示例书会在加载时自动迁移出去，个人书库因此保持干净。

写入失败时界面会显示重试入口；加载失败时不会用空书架覆盖现有数据。存储测试覆盖当前数据读写、写入顺序、待写入快照合并和错误处理；浏览器交互仍需在真实浏览器中验证。

### 图片与封面

项目自身的静态图片放在 `public/`。用户导入的书籍不写入这些项目目录：PDF 封面由首页渲染，EPUB、FB2 和 CBZ 封面从书籍中提取，TXT 或无法提取封面的书使用生成的封面。导入后的封面以 data URL 随书籍保存在浏览器 IndexedDB 中；PDF 文件也存放在 IndexedDB。阅读时的 `blob:` URL 是浏览器生成的临时本地地址。

导入 EPUB 时，图片资源可能需要在解析阶段通过 URL 读取，成功读取的图片会转换为 data URL 保存。当前 EPUB 解析侧重文本和纯图片章节，不保证保留文字与图片混排章节中的所有插图。下载到系统文件夹的电子书和封面预览需要通过书架的“导入书籍”选择，才会出现在网页书架。
