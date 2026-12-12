import { NextRequest, NextResponse } from "next/server";
import { getPlantReadings } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const limit = Number(req.nextUrl.searchParams.get("limit") ?? 120);
    return NextResponse.json(await getPlantReadings(code, limit));
  } catch (err) {
    return handleRouteError(err);
  }
}
