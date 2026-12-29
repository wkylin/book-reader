import type { ShelfBook } from "../domain/book";

/** Serialize writes and coalesce pending snapshots while a write is in flight. */
export function createLibrarySaveQueue(save: (books: ShelfBook[]) => Promise<void>) {
  type Waiter = { resolve: () => void; reject: (error: unknown) => void };
  let active = false;
  let pending: { books: ShelfBook[]; waiters: Waiter[] } | undefined;

  const flush = () => {
    if (active || !pending) return;
    const job = pending;
    pending = undefined;
    active = true;
    void Promise.resolve().then(() => save(job.books)).then(
      () => job.waiters.forEach(({ resolve }) => resolve()),
      (error: unknown) => job.waiters.forEach(({ reject }) => reject(error)),
    ).finally(() => {
      active = false;
      flush();
    });
  };

  return (books: ShelfBook[]): Promise<void> => {
    return new Promise<void>((resolve, reject) => {
      if (pending) {
        pending.books = books;
        pending.waiters.push({ resolve, reject });
      } else {
        pending = { books, waiters: [{ resolve, reject }] };
      }
      flush();
    });
  };
}
