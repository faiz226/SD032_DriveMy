import type { QueryClient } from "@tanstack/react-query";

let registered: QueryClient | null = null;

export function registerQueryClient(client: QueryClient) {
  registered = client;
}

/** Clear all cached TanStack Query data on sign-out to prevent cross-account leakage. */
export function clearQueryCache() {
  registered?.clear();
}
