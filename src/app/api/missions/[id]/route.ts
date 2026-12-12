import { NextRequest, NextResponse } from "next/server";
import { getMissionDetail } from "@/lib/db/queries";
import { handleRouteError, jsonError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return jsonError("ID misi tidak valid", 400);
    }
    const detail = await getMissionDetail(numericId);
    if (!detail) return jsonError("Misi tidak ditemukan", 404);
    return NextResponse.json(detail);
  } catch (err) {
    return handleRouteError(err);
  }
}
