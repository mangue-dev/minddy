"use client";

import { createContext } from "react";

/**
 * Whether the mention menus below are a page's (MIN-1065). A page can be
 * shared by link, so its menu lists the link guests among the people; an
 * issue or an objective is never shared that way and offers accounts only.
 */
export const PageMentionScope = createContext(false);
