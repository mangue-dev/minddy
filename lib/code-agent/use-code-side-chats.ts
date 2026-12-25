"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchCodeSideChats } from "../code-sessions-api";
import { sideChatsQueryKey } from "../query-keys";
import { workingSessionsPoll } from "./code-activity";

/** The person's side chats of a conversation (MIN-1279), read while `mainId` is given. */
export function useCodeSideChats(mainId: string | null) {
  return useQuery({
    queryKey: sideChatsQueryKey(mainId ?? ""),
    queryFn: () => fetchCodeSideChats(mainId!),
    enabled: mainId !== null,
    refetchInterval: (query) => workingSessionsPoll(query.state.data),
  });
}
