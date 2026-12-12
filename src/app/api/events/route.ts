import { NextRequest, NextResponse } from "next/server";
import { getEvents } from "@/lib/db/queries";
import { handleRouteError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const limit = Number(req.nextUrl.searchParams.get("limit") ?? 50);
    return NextResponse.json(await getEvents(limit));
  } catch (err) {
    return handleRouteError(err);
  }
}
