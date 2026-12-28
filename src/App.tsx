import { useLibraryPersistence } from "@/app/useLibraryPersistence";
import { ReadingView } from "@/features/reader/ReadingView";
import { ShelfView } from "@/features/shelf/ShelfView";
import { useReaderStore } from "@/store/readerStore";

export default function App() {
  const view = useReaderStore((state) => state.view);
  const transitionOrigin = useReaderStore((state) => state.transitionOrigin);
  const { status, saveError, retryLoad, retrySave } = useLibraryPersistence();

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
      {/* Keep the shelf's 3D previews mounted while the reader covers them. */}
      <div aria-hidden={view === "reading"} inert={view === "reading"}>
        <ShelfView />
      </div>
      {view === "reading" && <ReadingView origin={transitionOrigin} />}
      {saveError && (
        <div role="alert" className="fixed bottom-4 left-4 z-100 rounded bg-red-950 p-3 text-sm text-red-100 shadow-lg">
          书架更改未能保存。<button type="button" onClick={retrySave} className="ml-3 underline">重试保存</button>
        </div>
      )}
    </div>
  );
}
