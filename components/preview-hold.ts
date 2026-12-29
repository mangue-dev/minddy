"use client";

import { createContext } from "react";

/**
 * An open reader is a child of the thumbnail it was opened from, and closes
 * with it. What may fold or rearrange by itself around that thumbnail provides
 * this: a reader calls it as it opens, and what it returns once it has closed.
 * Null where nothing moves on its own.
 */
export const PreviewHoldContext = createContext<(() => () => void) | null>(null);
