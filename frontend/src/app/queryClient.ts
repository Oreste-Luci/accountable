import { matchQuery, MutationCache, notifyManager, QueryClient, type QueryKey } from '@tanstack/react-query';
import { ApiError } from '@/shared/api';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** The record a save deletes, so that nothing asks the backend for it again. */
      deletes?: QueryKey;
      /** For a save that looks after the stored data itself. */
      refreshesItself?: boolean;
    };
  }
}

// Changes to stored data reach the screen before the browser next draws it. Without this, a
// card dropped on the board would show in its old place for a moment.
notifyManager.setScheduler(queueMicrotask);

// The backend runs on this computer, so being offline must never hold a request back.
const networkMode = 'always';

export const queryClient: QueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode,
      refetchOnWindowFocus: false,
      // An answer from the backend won't change on a second try. A dropped connection might.
      retry: (failures, error) => !(error instanceof ApiError) && failures < 2,
    },
    mutations: { networkMode },
  },
  // Records show up on each other's pages and in the figures, so any save refreshes
  // whatever is on screen. The rest is refreshed when it's next opened. The save counts as
  // finished once the new data is in, so the screen never goes back to the old data.
  mutationCache: new MutationCache({
    onSuccess: (_data, _variables, _result, mutation) => {
      const { deletes, refreshesItself } = mutation.meta ?? {};
      if (refreshesItself) return undefined;
      return queryClient.invalidateQueries({
        predicate: (query) => !deletes || !matchQuery({ queryKey: deletes }, query),
      });
    },
  }),
});
