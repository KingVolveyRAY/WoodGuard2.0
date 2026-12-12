import { NextRequest, NextResponse } from "next/server";
import { getMissionsHistory } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const limit = Number(req.nextUrl.searchParams.get("limit") ?? 30);
    const offset = Number(req.nextUrl.searchParams.get("offset") ?? 0);
    return NextResponse.json(await getMissionsHistory(limit, offset));
  } catch (err) {
    return handleRouteError(err);
  }
}
