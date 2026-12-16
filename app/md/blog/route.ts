import type { NextRequest } from "next/server";
import { blogMarkdownResponse } from "@/lib/server/blog";

/** The proxy preserves the original public URL when rewriting to this handler. */
export function GET(request: NextRequest): Response {
  return blogMarkdownResponse(request.url);
}
