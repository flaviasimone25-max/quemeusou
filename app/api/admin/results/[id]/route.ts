import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin";
import { loadResult } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "não autorizado" }, { status: 401 });
  }

  const { id } = await context.params;
  const result = await loadResult(id);
  if (!result) return NextResponse.json({ error: "não encontrado" }, { status: 404 });
  return NextResponse.json({ result });
}
