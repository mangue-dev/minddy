import { hashKey, type Query, type QueryClient, type QueryKey } from "@tanstack/react-query";

/**
 * The cached query of this exact key. `QueryCache.find` answers the same, but
 * walks the cache and serializes the key of every query on the way: asked on
 * each cache event, that was the first cost of a board at work (MIN-1332).
 */
export function cachedQuery(client: QueryClient, key: QueryKey): Query | undefined {
  return client.getQueryCache().get(hashKey(key));
}
