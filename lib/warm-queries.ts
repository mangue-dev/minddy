import type { FetchQueryOptions, QueryClient } from "@tanstack/react-query";

/** Reads in flight at once: enough to finish quickly, few enough to leave the
    connection and the server to what is on screen. */
const CONCURRENCY = 4;

/**
 * Runs speculative reads in order, a few at a time. Fresh data is left alone
 * (`prefetchQuery` honors the cache's age) and a failure is silent: the screen
 * that needs the data reads it again. Returns a function that starts no more.
 */
export function warmQueries(client: QueryClient, reads: readonly FetchQueryOptions<unknown>[]): () => void {
  const queue = [...reads];
  let stopped = false;
  const work = async () => {
    for (let read = queue.shift(); read && !stopped; read = queue.shift()) await client.prefetchQuery(read);
  };
  for (let worker = 0; worker < CONCURRENCY; worker++) void work();
  return () => { stopped = true; };
}
