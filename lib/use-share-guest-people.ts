"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchShareGuestPeopleApi, type ShareGuestPerson } from "@/lib/pages-api";

const NONE: ShareGuestPerson[] = [];

/**
 * The share guests a page's mention menu lists among the people (MIN-1065):
 * every page link's guests for a member, the guests of their own link for a
 * guest.
 */
export function useShareGuestPeople(
  projectId: string | null | undefined,
  enabled: boolean,
): ShareGuestPerson[] {
  return useQuery({
    queryKey: ["share-guest-people", projectId],
    queryFn: () => fetchShareGuestPeopleApi(projectId!),
    enabled: !!projectId && enabled,
    staleTime: 60_000,
  }).data ?? NONE;
}
