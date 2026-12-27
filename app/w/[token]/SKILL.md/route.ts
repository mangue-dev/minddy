import { sharedWorkflowByToken } from "@/lib/server/workflow-shares";
import { writeWorkflowFile } from "@/lib/workflows/skill-file";

/**
 * `/w/[token]/SKILL.md`: the shared workflow as a file (MIN-1284), for a
 * download, for another minddy server's import and for any coding agent.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const shared = await sharedWorkflowByToken(token);
  // A disabled link must stop at once: neither answer is kept.
  const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" };
  if (!shared) return new Response("Not found\n", { status: 404, headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(writeWorkflowFile(shared.workflow), {
    headers: { ...headers, "Content-Type": "text/markdown; charset=utf-8" },
  });
}
