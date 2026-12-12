import { NextRequest, NextResponse } from "next/server";
import { getNotifications } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const limit = Number(req.nextUrl.searchParams.get("limit") ?? 50);
    return NextResponse.json(await getNotifications(limit));
  } catch (err) {
    return handleRouteError(err);
  }
}
