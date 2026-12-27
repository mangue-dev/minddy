"use client";

import { createContext, useContext } from "react";
import { useMobileLayout } from "@/lib/use-mobile-layout";

/**
 * True in the side panel (MIN-1358), as narrow as the issue's: the pull
 * request is laid out there as on a phone, whatever the window's width.
 */
const PrCompactContext = createContext(false);

export const PrCompactProvider = PrCompactContext.Provider;

/** Inside the side panel, on any screen: what CSS variants cannot tell. */
export function usePrInPanel(): boolean {
  return useContext(PrCompactContext);
}

/** Whether a pull request has a phone's width to lay itself out in. */
export function usePrCompact(): boolean {
  const mobile = useMobileLayout() === true;
  return useContext(PrCompactContext) || mobile;
}
