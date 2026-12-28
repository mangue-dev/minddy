import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { pageForActor, resolvePageActor } from "@/lib/server/page-actor";
import {
  convertPageDatabase,
  updatePageDatabase,
} from "@/lib/server/page-databases";

export async function PATCH(
  request: NextRequest,
  {
    params,
  }: {
    params: Promise<{ id: string; pageId: string }>;
  },
) {
  const { id, pageId } = await params;
  const auth = await resolvePageActor(request, id, pageId);
  if (!auth.ok) return auth.response;
  const t = await getTranslations("ApiErrors");
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: t("invalidJson") }, { status: 400 });
  }
  const convert =
    input !== null &&
    typeof input === "object" &&
    "operation" in input &&
    input.operation === "convert";
  const result = await (convert ? convertPageDatabase : updatePageDatabase)(
    id,
    pageId,
    auth.actor.id,
    input,
  );
  if (!result.ok)
    return NextResponse.json(
      { error: t(result.errorKey) },
      { status: result.status },
    );
  return NextResponse.json(
    pageForActor(auth.actor, result.page as unknown as Record<string, unknown>),
  );
}
