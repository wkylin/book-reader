import { useEffect } from "react";
import { useLibraryPersistence } from "@/app/useLibraryPersistence";
import { BookJourney } from "@/features/reader/BookJourney";
import { ShelfView } from "@/features/shelf/ShelfView";
import { useReaderStore } from "@/store/readerStore";

export default function App() {
  const view = useReaderStore((state) => state.view);
  const activeBookId = useReaderStore((state) => state.activeBookId);
  const transitionOrigin = useReaderStore((state) => state.transitionOrigin);
  const { status, saveError, retryLoad, retrySave, isolatedCount, exportIsolated, exportError } = useLibraryPersistence();

  useEffect(() => {
    if (status === "ready" && !performance.getEntriesByName("qiyue:shelf-ready").length) {
      performance.measure("qiyue:shelf-ready");
    }
  }, [status]);

  if (status === "loading") {
    return <div className="min-h-screen bg-stone-900 p-8 text-stone-300" role="status">正在加载书架…</div>;
  }

  if (status === "error" || status === "invalid") {
    return (
      <main className="min-h-screen bg-stone-900 p-8 text-stone-100">
        <h1 className="mb-3 text-xl">无法加载书架</h1>
        <p className="mb-4 text-stone-300">
          {status === "invalid" ? "书架数据不符合当前格式，请先更新数据。现有数据未被删除。" : "请检查浏览器的本地存储是否可用，然后重试。"}
        </p>
        <button type="button" onClick={retryLoad} className="rounded border border-amber-600 px-4 py-2 text-amber-300">重试</button>
      </main>
    );
  }

  return (
    <div className="font-serif">
      {/* Keep the selected slot mounted so the book can return to its live position. */}
      <div aria-hidden={view === "reading"} inert={view === "reading"}>
        <ShelfView />
      </div>
      {view === "reading" && activeBookId && <BookJourney key={activeBookId} id={activeBookId} origin={transitionOrigin} />}
      {isolatedCount > 0 && view === "shelf" && <aside className="library-storage-notice" role="status">
        {isolatedCount} 本书的记录暂时无法读取，其余藏书可以继续使用。
        <button onClick={() => void exportIsolated()}>导出原记录</button>
        {exportError && <span role="alert">{exportError}</span>}
      </aside>}
      {saveError && (
        <div role="alert" className="fixed bottom-4 left-4 z-100 rounded bg-red-950 p-3 text-sm text-red-100 shadow-lg">
          书架更改未能保存。<button type="button" onClick={retrySave} className="ml-3 underline">重试保存</button>
        </div>
      )}
    </div>
  );
}
